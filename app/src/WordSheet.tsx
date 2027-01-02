import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { explain, type Language } from "../../src/help/explain.ts";
import type { WordPair } from "../../src/normaliser/index.ts";
import { day } from "../../src/study/day.ts";
import { Speech } from "../modules/speech";
import { addWord, hasWord } from "./saved";
import { Button, colour, space, Text, text } from "./ui";
import { WORDS } from "./words";

export function WordSheet({ pair, sentence, rules, language, translate, onClose }: {
  pair: WordPair; sentence: string; /** A1 sees the meaning only. */ rules: boolean; language: Language; translate: boolean; onClose: () => void;
}) {
  const t = WORDS[language];
  const [meaning, setMeaning] = useState("");
  const [saved, setSaved] = useState(() => hasWord(pair.spoken));
  const [silent, setSilent] = useState(false);
  useEffect(() => {
    if (translate) Speech.translate(pair.standard, language).then(setMeaning, () => setMeaning(""));
  }, [pair, language, translate]);
  const say = (words: string) => setSilent(!Speech.say(words, 0.7));
  const save = () => {
    addWord({ spoken: pair.spoken, standard: pair.standard, meaning, language, added: day(), sentence });
    setSaved(true);
  };
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.shade} onPress={onClose} accessibilityLabel={t.close} accessibilityRole="button" />
      <ScrollView style={styles.sheet} contentContainerStyle={{ gap: space[1], padding: space[2] }}>
        <View>
          <Text style={{ color: colour.quiet }}>{t.heard}</Text>
          <Text bold style={{ fontSize: text.title }} accessibilityRole="header">{pair.spoken}</Text>
        </View>
        <View style={styles.card}>
          <Text bold style={{ fontSize: text.heading }}>{pair.standard}</Text>
          {meaning ? <Text>{meaning}</Text> : null}
        </View>
        {rules ? <Text>{explain(pair, language) ?? t.already}</Text> : null}
        {pair.unsure ? <Text style={{ color: colour.quiet }}>{t.unsure}</Text> : null}
        <View style={{ flexDirection: "row", gap: space[0] }}>
          <Button grow label={`▷ ${t.spoken}`} onPress={() => say(pair.spoken)} />
          <Button grow label={`▷ ${t.standard}`} onPress={() => say(pair.standard)} />
        </View>
        {silent ? <Text>{t.noVoice}</Text> : null}
        {saved ? <Text bold accessibilityLiveRegion="polite" style={{ color: colour.right, textAlign: "center", padding: space[1] }}>{t.saved} ✓{"\n"}{t.remembered}</Text>
          : <Button kind="main" label={t.save} onPress={save} />}
        <Button label={t.close} onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: "rgba(16,28,44,0.5)" },
  sheet: { flexGrow: 0, maxHeight: "80%", backgroundColor: colour.white, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  card: { backgroundColor: colour.mist, borderRadius: 20, padding: space[1], gap: 4 },
});
