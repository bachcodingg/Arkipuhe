import { useEffect, useState } from "react";
import { View } from "react-native";
import type { Language } from "../../src/help/explain.ts";
import { HELP } from "../../src/listen/help.ts";
import { items } from "../../src/study/content.ts";
import { day } from "../../src/study/day.ts";
import { answer, finish, session, type Card as ReviewCard } from "../../src/study/review.ts";
import { Speech } from "../modules/speech";
import { get, set } from "./store";
import { Button, Card, colour, Heading, Page, Quiet, space, Text, Title } from "./ui";
import { fill, WORDS } from "./words";

export function Review({ language, onDone }: { language: Language; onDone: () => void }) {
  const t = WORDS[language];
  // The set is chosen once, so answers do not change it on the way.
  const [{ cards, level, today }] = useState(() => {
    const level = get("levels").reading, today = day();
    return { cards: session(get("progress"), get("words"), items, level, language, today), level, today };
  });
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const card = cards[at], scored = cards.filter((c) => c.kind !== "speak").length;

  const record = (good: boolean) => {
    set("progress", answer(get("progress"), card!, good, level, today));
    if (good && card!.kind !== "speak") setRight(right + 1);
  };
  const next = () => {
    if (at + 1 === cards.length) set("progress", finish(get("progress"), level, today));
    setAt(at + 1);
  };
  if (!card) return (
    <Page>
      <Title>{t.doneTitle}</Title>
      <Text>{fill(t.doneText, { r: right, n: scored })}</Text>
      <View style={{ flex: 1 }} />
      <Button kind="main" label={t.back} onPress={onDone} />
    </Page>
  );
  return (
    <Page key={card.id}>
      <View style={{ flexDirection: "row", gap: space[0], alignItems: "center" }} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: cards.length, now: at + 1 }}>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colour.divider }}><View style={{ width: `${(100 * at) / cards.length}%`, height: 8, borderRadius: 4, backgroundColor: colour.lake }} /></View>
        <Quiet>{at + 1} / {cards.length}</Quiet>
      </View>
      {card.kind === "speak" ? <Speak card={card} language={language} onNext={(did) => { if (did) record(true); next(); }} />
        : <Choice card={card} language={language} speed={HELP[level].replaySpeed} showMeaning={level === "A2"} onAnswer={record} onNext={next} />}
      <Button label={t.back} onPress={onDone} />
    </Page>
  );
}

function Choice({ card, language, speed, showMeaning, onAnswer, onNext }: {
  card: ReviewCard; language: Language; speed: number; showMeaning: boolean; onAnswer: (right: boolean) => void; onNext: () => void;
}) {
  const t = WORDS[language];
  const [chosen, setChosen] = useState<number>();
  const [voice] = useState(() => Speech.hasVoice());
  const [shown, setShown] = useState(card.kind !== "summary" || !voice);
  const done = chosen !== undefined, good = chosen === card.right;
  useEffect(() => { Speech.say(card.say, speed); }, [card, speed]);
  const choose = (i: number) => { setChosen(i); onAnswer(i === card.right); };
  return <>
    {card.own ? <Quiet>{t.own}</Quiet> : null}
    <Card>
      {shown || done ? <Heading>{done ? card.say : card.text}</Heading> : <Button label={t.showText} onPress={() => setShown(true)} />}
      {/* Without a voice, a gap has more than one good answer until the meaning is known. */}
      {card.kind === "gap" && card.meaning && (done || showMeaning || !voice) ? <Text>{card.meaning}</Text> : null}
      {voice ? <Button label={`▷ ${t.play}`} onPress={() => Speech.say(card.say, speed)} /> : null}
    </Card>
    <Text bold>{card.kind === "word" ? t.qWord : card.kind === "summary" ? t.qSummary : t.qGap}</Text>
    {card.options.map((option, i) => (
      <Button key={option} off={done} kind={done && i === card.right ? "right" : done && i === chosen ? "wrong" : "plain"}
        label={done && i === card.right ? `${option} ✓` : done && i === chosen ? `${option} ✕` : option} onPress={() => choose(i)} />
    ))}
    {done ? <>
      <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
        <Text bold>{good ? t.right : fill(t.wrong, { a: card.options[card.right]! })}</Text>
        {card.standard && card.standard !== card.say ? <Text>{t.standard}: {card.standard}</Text> : null}
        {card.kind === "summary" ? <Text>{card.meaning}</Text> : null}
        {card.why ? <Text>{card.why}</Text> : null}
      </View>
      <Button kind="main" label={t.next} onPress={onNext} />
    </> : null}
  </>;
}

function Speak({ card, language, onNext }: { card: ReviewCard; language: Language; onNext: (did: boolean) => void }) {
  const t = WORDS[language];
  const [shown, setShown] = useState(false);
  return <>
    <Quiet>{t.qSpeak}</Quiet>
    <Card><Heading>{card.text}</Heading><Text>{card.meaning}</Text></Card>
    <Text>{t.speakHelp}</Text>
    {shown ? <Card><Text>{card.standard}</Text><Button label={`▷ ${t.play}`} onPress={() => Speech.say(card.standard, 1)} /></Card> : <Button label={t.example} onPress={() => setShown(true)} />}
    <Button kind="main" label={t.said} onPress={() => onNext(true)} />
    <Button label={t.notNow} onPress={() => onNext(false)} />
  </>;
}
