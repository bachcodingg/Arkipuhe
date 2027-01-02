import { useEffect, useState } from "react";
import { View } from "react-native";
import type { Language } from "../../src/help/explain.ts";
import { check } from "../../src/study/content.ts";
import { estimate, type Levels } from "../../src/study/level.ts";
import { LEVELS, type Level } from "../../src/study/types.ts";
import { Speech } from "../modules/speech";
import { get, set } from "./store";
import { Button, Card, Heading, Page, Quiet, space, Text, Title } from "./ui";
import { fill, WORDS } from "./words";

/** First use: take the check, or choose one level for everything. */
export function ChooseLevel({ language, onCheck, onDone }: { language: Language; onCheck: () => void; onDone: () => void }) {
  const t = WORDS[language];
  const [level, setLevel] = useState<Level>(get("levels").reading);
  return (
    <Page>
      <Title>{t.levelTitle}</Title>
      <Text>{t.levelCheck}</Text>
      <Button kind="main" label={t.startCheck} onPress={onCheck} />
      <Quiet>{t.orChoose}</Quiet>
      {LEVELS.map((l) => <Button key={l} label={`${l}: ${t[l]}${l === level ? " ✓" : ""}`} onPress={() => setLevel(l)} />)}
      <View style={{ flex: 1 }} />
      <Button label={fill(t.skipCheck, { l: level })} onPress={() => { set("levels", { listening: level, reading: level }); onDone(); }} />
    </Page>
  );
}

/** Four buttons in a row, for the Me tab. */
export function LevelSwitch({ label, level, onChange }: { label: string; level: Level; onChange: (level: Level) => void }) {
  return <>
    <Text bold>{label}</Text>
    <View style={{ flexDirection: "row", gap: space[0] }}>
      {LEVELS.map((l) => <Button key={l} grow kind={l === level ? "main" : "plain"} label={l} name={`${label}, ${l}${l === level ? " ✓" : ""}`} onPress={() => onChange(l)} />)}
    </View>
  </>;
}

/** The order of the options changes from question to question, but not between two tries. */
const order = (i: number) => [[0, 1, 2], [1, 0, 2], [2, 1, 0], [1, 2, 0]][i % 4]!;

export function LevelCheck({ language, onDone, onBack }: { language: Language; onDone: () => void; onBack: () => void }) {
  const t = WORDS[language];
  const [voice] = useState(() => Speech.hasVoice());
  const questions = voice ? check : check.filter((q) => q.skill === "reading");
  const [answers, setAnswers] = useState<boolean[]>([]);
  const at = answers.length, question = questions[at];
  useEffect(() => { if (question?.skill === "listening") Speech.say(question.text, 0.9); }, [question]);

  if (!question) {
    const part = (skill: "listening" | "reading") => estimate(questions.map((q, i) => ({ level: q.level, right: answers[i]!, skill: q.skill })).filter((a) => a.skill === skill));
    const reading = part("reading"), found: Levels = { reading, listening: voice ? part("listening") : reading };
    return (
      <Page>
        <Title>{t.estimateTitle}</Title>
        <Card><Heading>{t.levelListening}: {found.listening}</Heading><Text>{t[found.listening]}</Text></Card>
        <Card><Heading>{t.levelReading}: {found.reading}</Heading><Text>{t[found.reading]}</Text></Card>
        {voice ? null : <Text>{t.noListening}</Text>}
        <Quiet>{t.levelCheck}</Quiet>
        <View style={{ flex: 1 }} />
        <Button kind="main" label={t.useLevels} onPress={() => { set("levels", found); onDone(); }} />
        <Button label={t.back} onPress={onBack} />
      </Page>
    );
  }
  const reply = (right: boolean) => setAnswers([...answers, right]);
  return (
    <Page key={at}>
      <Quiet>{at + 1} / {questions.length}</Quiet>
      <Card>{question.skill === "listening" ? <Button kind="main" label={`▷ ${t.play}`} onPress={() => Speech.say(question.text, 0.9)} /> : <Heading>{question.text}</Heading>}</Card>
      <Text bold>{question.question[language]}</Text>
      {order(at).map((i) => <Button key={i} label={question.options[i]![language]} onPress={() => reply(i === 0)} />)}
      <Button label={t.dontKnow} onPress={() => reply(false)} />
      <View style={{ flex: 1 }} />
      <Button label={t.back} onPress={onBack} />
    </Page>
  );
}
