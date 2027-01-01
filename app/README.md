# The app, weeks 8 to 11

Android, A2 level, in English, Vietnamese and Russian. It has the first-use
screens, Listen and word help. Today, Words, Review, Talk and Share come in weeks 15
to 20. Everything runs on the phone: sound is never saved or sent.

## Get it

Every push builds an APK: **Actions → App → latest run → arkipuhe-apk**. Copy it to
an Android phone (7.0 or newer, 64-bit) and open it. Android warns about apps from
outside the store. The APK is signed with a public test key, which is fine for
testers and not for Google Play.

The first start unpacks the speech model. Translation downloads once, about 60 MB,
and then works in flight mode.

## How it fits together

| Part | Where |
| --- | --- |
| When to recognise, and what to show | `../src/listen`, tested without a phone |
| Spoken to standard Finnish | `../src/normaliser` and `../ml/normaliser/normaliser.onnx` |
| Explanations | `../src/help/explain.ts` |
| Microphone, models, translation, voice | `modules/speech`, one Kotlin file |
| Screens | `src` |

Recogniser: Aalto's [colloquial Finnish wav2vec2-base](https://huggingface.co/GetmanY1/wav2vec2-base-fi-lp-cont-pt-1500h)
(Apache 2.0), made smaller by `../ml/export_recogniser.py`. Translation: Google ML Kit,
on the phone, through English.

## Work on it

`npm install`, then `npm run typecheck`. A full build needs the Android SDK, the two
models in `modules/speech/android/src/main/assets` and about 10 GB of disk; the steps
are in `../.github/workflows/app.yml`. `test/emulator.py` walks through the app with
recorded speech instead of a microphone.
