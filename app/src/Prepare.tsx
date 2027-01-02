import { useEffect, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import type { Language } from "../../src/help/explain.ts";
import { situations } from "../../src/study/content.ts";
import { Speech } from "../modules/speech";
import { Button, colour, Page, Quiet, radius, space, Text, Title, text } from "./ui";
import { WORDS } from "./words";

/** Ten sentences the user will probably hear. Tap one to hear it. */
export function Prepare({ id, language, onBack }: { id: string; language: Language; onBack: () => void }) {
  const t = WORDS[language], situation = situations.find((s) => s.id === id)!;
  const [silent, setSilent] = useState(false);
  const say = (words: string) => setSilent(!Speech.say(words, 0.8));
  useEffect(() => () => void Speech.say("", 1), []);
  return (
    <Page>
      <Quiet>{situation.title[language]}</Quiet>
      <Title>{t.willHear}</Title>
      <Quiet>{t.draft}</Quiet>
      {silent ? <Text>{t.noVoice}</Text> : null}
      {situation.sentences.map((s) => (
        <Pressable key={s.spoken} onPress={() => say(s.spoken)} accessibilityRole="button" accessibilityLabel={`${t.play}: ${s.spoken} ${t.a11yStandard}: ${s.standard} ${s.meaning[language]}`}
          style={({ pressed }) => [styles.sentence, pressed && { opacity: 0.75 }]}>
          <Text bold style={{ fontSize: text.heading }}>▷ {s.spoken}</Text>
          {s.standard === s.spoken ? null : <Text>{s.standard}</Text>}
          <Quiet>{s.meaning[language]}</Quiet>
        </Pressable>
      ))}
      <Button kind="main" label={t.playAll} onPress={() => say(situation.sentences.map((s) => s.spoken).join(" "))} />
      <Button label={t.back} onPress={onBack} />
    </Page>
  );
}

const styles = StyleSheet.create({
  sentence: { backgroundColor: colour.mist, borderRadius: radius.card, padding: space[1], gap: 4 },
});
