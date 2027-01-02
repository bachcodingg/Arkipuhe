import { View } from "react-native";
import type { Language } from "../../src/help/explain.ts";
import { situations } from "../../src/study/content.ts";
import { reviewDays } from "../../src/study/review.ts";
import { Speech } from "../modules/speech";
import type { Go } from "./App";
import { removeWord } from "./saved";
import { useStored } from "./store";
import { Button, Card, Heading, Page, Quiet, space, Text, Title } from "./ui";
import { fill, WORDS } from "./words";

/** Box 3 means right three times in a row, over at least a week. */
const LEARNED = 3;

export function WordsTab({ language, go }: { language: Language; go: Go }) {
  const t = WORDS[language], words = useStored("words"), progress = useStored("progress");
  const learned = Object.values(progress.cards).filter((c) => c.box >= LEARNED).length;
  return (
    <Page>
      <Title>{t.words}</Title>
      <Card><Heading>{t.progress}</Heading><Text>{fill(t.reviewDays, { n: reviewDays(progress) })}</Text><Text>{fill(t.learned, { n: learned })}</Text></Card>
      <Heading>{t.savedWords}</Heading>
      {words.length === 0 ? <Card><Text bold>kaheksalt → kahdeksalta</Text><Quiet>{t.noWords}</Quiet></Card> : [...words].reverse().map((w) => (
        <Card key={w.spoken}>
          <Text bold>{w.spoken === w.standard ? w.spoken : `${w.spoken} → ${w.standard}`}</Text>
          {w.meaning ? <Text>{w.meaning}</Text> : null}
          {w.sentence && w.sentence !== w.spoken ? <Quiet>{w.sentence}</Quiet> : null}
          <View style={{ flexDirection: "row", gap: space[0] }}>
            <Button grow label={`▷ ${t.play}`} name={`${t.play}: ${w.spoken}`} onPress={() => Speech.say(w.spoken, 0.7)} />
            <Button grow label={t.remove} name={`${t.remove}: ${w.spoken}`} onPress={() => removeWord(w.spoken)} />
          </View>
        </Card>
      ))}
      <Heading>{t.topics}</Heading>
      {situations.map((s) => <Button key={s.id} label={s.title[language]} onPress={() => go({ to: "prepare", situation: s.id, from: "words" })} />)}
    </Page>
  );
}
