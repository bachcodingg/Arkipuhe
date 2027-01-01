import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Animated, Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { motion } from "../../src/design/tokens.ts";
import type { Language } from "../../src/help/explain.ts";
import type { WordPair } from "../../src/normaliser/index.ts";
import { Speech } from "../modules/speech";
import { Button, colour, radius, space, Text, text, useCaptionColour } from "./ui";
import { useListen, type Line } from "./useListen";
import { WordSheet } from "./WordSheet";
import { WORDS } from "./words";

const SIZES = [24, 30, 36, 44];
const NOISY = 0.55;

export function Listen({ language, microphone, onLanguage }: { language: Language; microphone: boolean; onLanguage: () => void }) {
  const t = WORDS[language], background = useCaptionColour();
  const [running, setRunning] = useState(true);
  const [size, setSize] = useState(() => Number(Speech.read("size")) || text.caption);
  const [pack, setPack] = useState<"unknown" | "missing" | "loading" | "failed" | "ready" | "skipped">("unknown");
  const [word, setWord] = useState<WordPair>();
  const { state, lines, type } = useListen(language, running && microphone, pack === "ready");
  const now = lines.at(-1);

  useEffect(() => {
    Speech.hasLanguage(language).then((have) => setPack(have ? "ready" : "missing"), () => setPack("missing"));
  }, [language]);
  const download = () => {
    setPack("loading");
    Speech.downloadLanguage(language).then(() => setPack("ready"), () => setPack("failed"));
  };
  const nextSize = () => {
    const next = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length]!;
    setSize(next);
    Speech.write("size", String(next));
  };
  const hint = state === "failed" ? t.failed : state === "starting" ? t.starting : !microphone ? "" : !running ? t.paused
    : !now ? t.waiting : now.sure < NOISY ? t.noisy : now.pairs.some((p) => p.unsure) ? t.dotted : t.waiting;

  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      <View style={styles.row}>
        <Chip label="A2" />
        <Pressable onPress={onLanguage} accessibilityRole="button" accessibilityLabel={t.change} hitSlop={12}><Chip label={language.toUpperCase()} /></Pressable>
        <View style={{ flex: 1 }} />
        <Chip label={t.onPhone} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: space[2], paddingVertical: space[1] }}>
        {lines.slice(-4, -1).map((line) => (
          <View key={line.id} style={styles.older}>
            <Text bold style={{ color: colour.older }}>{line.pairs.map((p) => p.spoken).join(" ")}</Text>
            {line.translation ? <Text style={{ color: colour.older }}>{line.translation}</Text> : null}
          </View>
        ))}
        {now ? <Newest key={now.id} line={now} size={size} onWord={setWord} t={t} /> : null}
        {state === "starting" ? <ActivityIndicator color={colour.white} size="large" /> : null}
      </ScrollView>

      {pack === "missing" || pack === "loading" || pack === "failed" ? (
        <View style={styles.card}>
          <Text bold>{t.packTitle}</Text>
          <Text>{pack === "failed" ? t.packFailed : t.packText}</Text>
          {pack === "loading"
            ? <View style={styles.row}><ActivityIndicator color={colour.lake} /><Text>{t.downloading}</Text></View>
            : <><Button label={t.download} kind="main" onPress={download} /><Button label={t.later} onPress={() => setPack("skipped")} /></>}
        </View>
      ) : null}
      {microphone ? null : <Typing t={t} onShow={type} />}

      <Text accessibilityLiveRegion="polite" style={{ color: colour.older, textAlign: "center", fontSize: text.small }}>{hint}</Text>
      <View style={styles.row}>
        {microphone ? <Button kind="white" grow label={running ? t.pause : t.resume} onPress={() => setRunning(!running)} />
          : <Button kind="white" grow label={t.settings} onPress={() => void Linking.openSettings()} />}
        <Button kind="outline" label="Aa" name={t.size} onPress={nextSize} />
      </View>
      {word ? <WordSheet pair={word} language={language} translate={pack === "ready"} onClose={() => setWord(undefined)} /> : null}
    </View>
  );
}

const Chip = ({ label }: { label: string }) => <View style={styles.chip}><Text bold style={{ color: colour.white, fontSize: text.small }}>{label}</Text></View>;

/** The newest sentence slides up once. Later corrections change words in place, so reading is not disturbed. */
function Newest({ line, size, onWord, t }: { line: Line; size: number; onWord: (pair: WordPair) => void; t: (typeof WORDS)[Language] }) {
  const move = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((still) =>
      Animated.timing(move, { toValue: 0, duration: still ? 0 : motion.newSentence, useNativeDriver: true }).start());
  }, [move]);
  const shift = useMemo(() => move.interpolate({ inputRange: [0, 1], outputRange: [0, 24] }), [move]);
  return (
    <Animated.View style={{ gap: space[1], transform: [{ translateY: shift }] }}>
      <View style={styles.words}>
        {line.pairs.map((pair, i) => (
          <Pressable key={i} onPress={() => onWord(pair)} accessibilityRole="button" hitSlop={4}
            accessibilityLabel={[pair.spoken, pair.changed && `${t.a11yStandard} ${pair.standard}`, pair.unsure && t.a11yUnsure].filter(Boolean).join(", ")}>
            <Text bold style={[{ color: colour.white, fontSize: size }, pair.unsure && styles.unsure]}>{pair.spoken}</Text>
            {pair.changed ? <View style={styles.standard}><Text bold style={{ fontSize: size * 0.55 }}>{pair.standard}</Text></View> : null}
          </Pressable>
        ))}
      </View>
      {line.translation ? <Text style={{ color: colour.white, fontSize: size * 0.7 }}>{line.translation}</Text> : null}
    </Animated.View>
  );
}

function Typing({ t, onShow }: { t: (typeof WORDS)[Language]; onShow: (text: string) => void }) {
  const [value, setValue] = useState("");
  const submit = () => { if (value.trim()) onShow(value); setValue(""); };
  return (
    <View style={styles.card}>
      <TextInput value={value} onChangeText={setValue} onSubmitEditing={submit} placeholder={t.typeHere} accessibilityLabel={t.typeHere}
        placeholderTextColor={colour.quiet} autoCorrect={false} style={styles.input} />
      <Button kind="main" label={t.show} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: space[1], gap: space[1] },
  row: { flexDirection: "row", gap: space[0], alignItems: "center" },
  chip: { borderRadius: radius.card, backgroundColor: "rgba(255,255,255,0.14)", paddingHorizontal: 12, paddingVertical: 6 },
  older: { borderBottomWidth: 1, borderColor: colour.older, paddingBottom: space[0] },
  words: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: space[0] },
  unsure: { textDecorationLine: "underline", textDecorationStyle: "dotted" },
  standard: { alignSelf: "flex-start", backgroundColor: colour.cloudberry, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  card: { backgroundColor: colour.white, borderRadius: radius.card, padding: space[1], gap: space[0] },
  input: { borderWidth: 1, borderColor: colour.outline, borderRadius: radius.control, minHeight: 48, paddingHorizontal: 12, fontSize: text.body, color: colour.ink },
});
