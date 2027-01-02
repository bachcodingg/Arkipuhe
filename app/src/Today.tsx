import { useState } from "react";
import { View } from "react-native";
import type { Language } from "../../src/help/explain.ts";
import { items, situations } from "../../src/study/content.ts";
import { addDays, day } from "../../src/study/day.ts";
import { quietFor, suggest } from "../../src/study/level.ts";
import { session } from "../../src/study/review.ts";
import type { Go } from "./App";
import { set, useStored } from "./store";
import { Button, Card, Heading, Page, Quiet, space, Text, Title } from "./ui";
import { fill, WORDS } from "./words";

const dayName = (date: string, language: Language, style: "long" | "short" = "long") => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12).toLocaleDateString(language, { weekday: style, day: "numeric", month: style });
};

export function Today({ language, go }: { language: Language; go: Go }) {
  const t = WORDS[language], today = day();
  const event = useStored("event"), progress = useStored("progress"), levels = useStored("levels"), words = useStored("words"), peeks = useStored("peeks"), quietUntil = useStored("quietUntil");
  const situation = event && event.date >= today ? situations.find((s) => s.id === event.situation) : undefined;
  const size = session(progress, words, items, levels.reading, language, today).length;
  const done = progress.days.some((d) => d.date === today && d.finished);
  const idea = suggest(levels, progress, peeks, today, quietUntil);
  const first = situation?.sentences[0];

  return (
    <Page>
      <View><Quiet>{dayName(today, language)}</Quiet><Title>{t.today}</Title></View>
      <Card>
        {situation && event && first ? <>
          <Quiet>{t.nextEvent}, {event.date === today ? t.today : dayName(event.date, language)}</Quiet>
          <Heading>{situation.title[language]}</Heading>
          <Text>{t.willHear}: “{first.spoken}”</Text>
          <Button kind="main" label={t.prepare} onPress={() => go({ to: "prepare", situation: situation.id })} />
          <Button label={t.remove} onPress={() => set("event", null)} />
        </> : <>
          <Text>{t.noEvent}</Text>
          <Button label={t.chooseEvent} onPress={() => go({ to: "events" })} />
        </>}
      </Card>
      <Button kind="main" label={t.listenNow} onPress={() => go({ to: "listen" })} />
      <Card>
        <Heading>{t.review}</Heading>
        {done ? <Text>{t.doneTitle} ✓</Text> : <Quiet>{levels.reading}, {fill(t.reviewSize, { n: size })}</Quiet>}
        <Button kind={done ? "plain" : "main"} label={done ? t.more : t.start} onPress={() => go({ to: "review" })} />
      </Card>
      {idea ? <Card>
        <Text>{fill(idea.skill === "reading" ? t.up : t.down, { l: idea.to })}</Text>
        <View style={{ flexDirection: "row", gap: space[0] }}>
          <Button grow label={fill(t.changeTo, { l: idea.to })} onPress={() => set("levels", { ...levels, [idea.skill]: idea.to })} />
          <Button grow label={t.notNow} onPress={() => set("quietUntil", quietFor(today))} />
        </View>
      </Card> : null}
    </Page>
  );
}

export function Events({ language, go }: { language: Language; go: Go }) {
  const t = WORDS[language], today = day();
  const [chosen, setChosen] = useState<string>();
  const choose = (date: string) => { set("event", { situation: chosen!, date }); go({ to: "today" }); };
  return (
    <Page key={chosen ?? ""}>
      <Title>{chosen ? t.when : t.chooseEvent}</Title>
      {chosen
        ? Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((date, i) => <Button key={date} label={i === 0 ? t.today : i === 1 ? t.tomorrow : dayName(date, language)} onPress={() => choose(date)} />)
        : situations.map((s) => <Button key={s.id} label={s.title[language]} onPress={() => setChosen(s.id)} />)}
      <Button label={t.back} onPress={() => (chosen ? setChosen(undefined) : go({ to: "today" }))} />
    </Page>
  );
}
