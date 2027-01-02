package fi.arkipuhe.speech

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.speech.tts.TextToSpeech
import android.util.Log
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.Translator
import com.google.mlkit.nl.translate.TranslatorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.nio.LongBuffer
import java.util.Locale
import java.util.concurrent.Executors
import kotlin.concurrent.thread
import kotlin.math.exp

private const val RATE = 16_000

/**
 * Microphone, the two models, translation and voice. All decisions live in TypeScript,
 * where they are tested. Sound stays in memory and is never written to a file.
 */
class SpeechModule : Module() {
  private val context: Context get() = requireNotNull(appContext.reactContext)
  private val onnx by lazy { OrtEnvironment.getEnvironment() }
  private val sessions = mutableMapOf<String, OrtSession>()
  private val worker = Executors.newSingleThreadExecutor()
  private val translators = mutableMapOf<String, Translator>()
  private val waiting = ByteArrayOutputStream()
  @Volatile private var listening = false
  private var voice: TextToSpeech? = null
  @Volatile private var voiceReady = false

  override fun definition() = ModuleDefinition {
    Name("ArkipuheSpeech")

    OnCreate {
      voice = TextToSpeech(context) { status ->
        val finnish = voice?.setLanguage(Locale("fi", "FI")) ?: TextToSpeech.LANG_NOT_SUPPORTED
        voiceReady = status == TextToSpeech.SUCCESS && finnish >= TextToSpeech.LANG_AVAILABLE
      }
    }

    OnDestroy {
      listening = false
      voice?.shutdown()
      translators.values.forEach { it.close() }
      worker.execute { sessions.values.forEach { it.close() } }
      worker.shutdown()
    }

    AsyncFunction("load") { model: String, promise: Promise ->
      background(promise) { session(model); null }
    }

    /** 16-bit sound in; for each step, the best letter and its chance out. */
    AsyncFunction("recognise") { sound: ByteArray, promise: Promise ->
      background(promise) {
        val samples = ByteBuffer.wrap(sound).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
        val floats = FloatArray(samples.remaining()) { samples.get(it) / 32768f }
        OnnxTensor.createTensor(onnx, FloatBuffer.wrap(floats), longArrayOf(1, floats.size.toLong()))
          .use { best("recogniser", "sound", it) }
      }
    }

    AsyncFunction("normalise") { letters: List<Int>, promise: Promise ->
      background(promise) {
        val ids = LongArray(letters.size) { letters[it].toLong() }
        OnnxTensor.createTensor(onnx, LongBuffer.wrap(ids), longArrayOf(1, ids.size.toLong()))
          .use { best("normaliser", "chars", it) }
      }
    }

    Function("startListening") { start() }

    Function("stopListening") { listening = false }

    /** Sound heard since the last call, as 16-bit samples at 16 kHz. */
    Function("takeSound") {
      synchronized(waiting) { waiting.toByteArray().also { waiting.reset() } }
    }

    AsyncFunction("hasLanguage") { language: String, promise: Promise ->
      RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel::class.java)
        .addOnSuccessListener { models ->
          val have = models.map { it.language } + TranslateLanguage.ENGLISH
          promise.resolve(have.containsAll(listOf(TranslateLanguage.FINNISH, language)))
        }
        .addOnFailureListener { promise.reject(problem("LANGUAGE", it)) }
    }

    AsyncFunction("downloadLanguage") { language: String, promise: Promise ->
      translator(language).downloadModelIfNeeded(DownloadConditions.Builder().build())
        .addOnSuccessListener { promise.resolve(null) }
        .addOnFailureListener {
          Log.w("Arkipuhe", "Translation download failed", it)
          promise.reject(problem("DOWNLOAD", it))
        }
    }

    AsyncFunction("translate") { text: String, language: String, promise: Promise ->
      translator(language).translate(text)
        .addOnSuccessListener { promise.resolve(it) }
        .addOnFailureListener { promise.reject(problem("TRANSLATE", it)) }
    }

    /** False when the phone has no Finnish voice. */
    Function("say") { text: String, speed: Float ->
      voice?.setSpeechRate(speed)
      voiceReady && voice?.speak(text, TextToSpeech.QUEUE_FLUSH, null, text) == TextToSpeech.SUCCESS
    }

    Function("hasVoice") { voiceReady }

    Function("read") { key: String -> store().getString(key, null) }

    Function("write") { key: String, value: String -> store().edit().putString(key, value).apply() }
  }

  private fun store() = context.getSharedPreferences("arkipuhe", Context.MODE_PRIVATE)

  private fun problem(code: String, cause: Throwable) = CodedException(code, cause.message, cause)

  private fun background(promise: Promise, work: () -> Any?) = worker.execute {
    try {
      promise.resolve(work())
    } catch (cause: Throwable) {
      promise.reject(problem("MODEL", cause))
    }
  }

  /** ONNX Runtime opens a file without filling the Java heap, so the packed model is unpacked once per app version. */
  private fun session(model: String): OrtSession = sessions.getOrPut(model) {
    val version = context.packageManager.getPackageInfo(context.packageName, 0).lastUpdateTime
    val file = File(context.noBackupFilesDir, "$model-$version.onnx")
    if (!file.exists()) {
      context.noBackupFilesDir.listFiles { f -> f.name.startsWith("$model-") }?.forEach { it.delete() }
      val partial = File(file.path + ".part")
      context.assets.open("$model.onnx").use { from -> partial.outputStream().use { from.copyTo(it) } }
      check(partial.renameTo(file)) { "Could not unpack $model" }
    }
    val options = OrtSession.SessionOptions().apply { setIntraOpNumThreads(4) }
    onnx.createSession(file.path, options)
  }

  private fun best(model: String, input: String, tensor: OnnxTensor): Map<String, Any> =
    session(model).run(mapOf(input to tensor)).use { result ->
      val output = result[0] as OnnxTensor
      val (_, steps, choices) = output.info.shape.map { it.toInt() }
      val scores = output.floatBuffer
      val best = ArrayList<Int>(steps)
      val chance = ArrayList<Double>(steps)
      for (step in 0 until steps) {
        val from = step * choices
        var top = 0
        for (i in 1 until choices) if (scores.get(from + i) > scores.get(from + top)) top = i
        var sum = 0.0
        for (i in 0 until choices) sum += exp((scores.get(from + i) - scores.get(from + top)).toDouble())
        best.add(top)
        chance.add(1 / sum)
      }
      mapOf("best" to best, "chance" to chance)
    }

  private fun translator(language: String) = try {
    translators.getOrPut(language) {
      Translation.getClient(
        TranslatorOptions.Builder().setSourceLanguage(TranslateLanguage.FINNISH).setTargetLanguage(language).build()
      )
    }
  } catch (cause: Throwable) {
    Log.w("Arkipuhe", "The translator could not start", cause)
    throw cause
  }

  @SuppressLint("MissingPermission") // TypeScript asks first; without it AudioRecord fails below.
  private fun start() {
    if (listening) return
    synchronized(waiting) { waiting.reset() }
    // For automatic tests: a file pushed with adb is heard instead of the microphone.
    val test = File(context.getExternalFilesDir(null), "test.pcm")
    if (test.exists()) return play(test)
    val size = maxOf(AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT), RATE)
    val microphone = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, size)
    if (microphone.state != AudioRecord.STATE_INITIALIZED) {
      microphone.release()
      throw CodedException("MICROPHONE", "The microphone could not be opened", null)
    }
    listening = true
    microphone.startRecording()
    thread(name = "microphone") {
      val piece = ByteArray(RATE / 10 * 2)
      while (listening) {
        val count = microphone.read(piece, 0, piece.size)
        // The phone must not caption its own voice.
        if (count > 0 && voice?.isSpeaking == true) piece.fill(0)
        if (count > 0) synchronized(waiting) { waiting.write(piece, 0, count) } else if (count < 0) break
      }
      listening = false
      microphone.stop()
      microphone.release()
    }
  }

  private fun play(file: File) {
    listening = true
    thread(name = "test sound") {
      file.inputStream().use { sound ->
        val piece = ByteArray(RATE / 10 * 2)
        while (listening) {
          val count = sound.read(piece)
          if (count > 0) synchronized(waiting) { waiting.write(piece, 0, count) }
          else synchronized(waiting) { waiting.write(ByteArray(piece.size)) }
          Thread.sleep(100)
        }
      }
    }
  }
}
