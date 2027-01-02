import { AtkinsonHyperlegible_400Regular } from "@expo-google-fonts/atkinson-hyperlegible/400Regular";
import { AtkinsonHyperlegible_700Bold } from "@expo-google-fonts/atkinson-hyperlegible/700Bold";
import { NotoSans_400Regular } from "@expo-google-fonts/noto-sans/400Regular";
import { NotoSans_700Bold } from "@expo-google-fonts/noto-sans/700Bold";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, BackHandler, PermissionsAndroid, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { LANGUAGES, type Language } from "../../src/help/explain.ts";
import { Speech } from "../modules/speech";
import { Listen } from "./Listen";
import { ChooseLevel, LevelCheck } from "./Level";
import { Me } from "./Me";
import { Prepare } from "./Prepare";
import { Review } from "./Review";
import { Events, Today } from "./Today";
import { Button, Card, colour, Page, Quiet, space, Text, text, Title, touch, useCaptionColour } from "./ui";
import { WordsTab } from "./WordsTab";
import { WORDS } from "./words";

const NAMES: Record<Language, string> = { en: "English", vi: "Tiếng Việt", ru: "Русский" };
const RECORD = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO!;
const TABS = ["today", "listen", "words", "me"] as const;
type Tab = (typeof TABS)[number];
/** `from` is where Back leads. Without it, the screen belongs to first use or to Today. */
export type Route = { to: Tab | "events" | "review" | "level" | "microphone" } | { to: "language" | "check"; from?: "me" } | { to: "prepare"; situation: string; from?: "words" };
export type Go = (route: Route) => void;

const isTab = (name: string): name is Tab => (TABS as readonly string[]).includes(name);
/** Where the phone's Back button leads. Nothing means it closes the app. */
function backFrom(route: Route): Route | undefined {
  switch (route.to) {
    case "today": return undefined;
    case "level": return { to: "language" };
    case "microphone": return { to: "level" };
    case "language": return route.from ? { to: route.from } : undefined;
    case "check": return { to: route.from ?? "level" };
    case "prepare": return { to: route.from ?? "today" };
    default: return { to: "today" };
  }
}

export function App() {
  const [fonts, fontProblem] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, NotoSans_400Regular, NotoSans_700Bold });
  const [language, setLanguage] = useState<Language>(() => LANGUAGES.find((l) => l === Speech.read("language")) ?? "en");
  const [route, go] = useState<Route>(() => ({ to: Speech.read("started") ? "today" : "language" }));
  const [microphone, setMicrophone] = useState(false);
  const captions = useCaptionColour();

  // The permission can also change in the phone's settings while the app is in the background.
  useEffect(() => {
    const check = () => void PermissionsAndroid.check(RECORD).then(setMicrophone);
    check();
    const watch = AppState.addEventListener("change", (now) => { if (now === "active") check(); });
    return () => watch.remove();
  }, []);

  useEffect(() => {
    const button = BackHandler.addEventListener("hardwareBackPress", () => {
      const back = backFrom(route);
      if (back) go(back);
      return !!back;
    });
    return () => button.remove();
  }, [route]);

  const t = WORDS[language];
  const start = () => { Speech.write("started", "yes"); go({ to: "today" }); };
  const allow = async () => {
    setMicrophone((await PermissionsAndroid.request(RECORD)) === PermissionsAndroid.RESULTS.GRANTED);
    start();
  };
  const choose = (l: Language) => { setLanguage(l); Speech.write("language", l); };
  const back = () => go(backFrom(route) ?? { to: "today" });
  if (!fonts && !fontProblem) return null;

  const dark = route.to === "listen";
  const screen = () => {
    switch (route.to) {
      case "language": return (
        <Page>
          <Title>{t.chooseLanguage}</Title>
          <Quiet>{t.languageWhy}</Quiet>
          {LANGUAGES.map((l) => <Button key={l} label={NAMES[l]} kind={l === language ? "main" : "plain"} onPress={() => choose(l)} />)}
          <View style={{ flex: 1 }} />
          <Button kind="main" label={t.next} onPress={() => go({ to: route.from ?? "level" })} />
        </Page>
      );
      case "level": return <ChooseLevel language={language} onCheck={() => go({ to: "check" })} onDone={() => (microphone ? start() : go({ to: "microphone" }))} />;
      case "check": return <LevelCheck language={language} onBack={back} onDone={() => (route.from ? go({ to: route.from }) : microphone ? start() : go({ to: "microphone" }))} />;
      case "microphone": return (
        <Page>
          <Title>{t.microphoneTitle}</Title>
          <Text>{t.microphoneWhy}</Text>
          <Card><Text bold>{t.privateTitle}</Text><Text>{t.privateText}</Text></Card>
          <Card><Text bold>{t.askTitle}</Text><Text>{t.askText}</Text></Card>
          <Quiet>{t.professional}</Quiet>
          <View style={{ flex: 1 }} />
          <Button kind="main" label={t.allow} onPress={() => void allow()} />
          <Button label={t.type} onPress={start} />
        </Page>
      );
      case "today": return <Today language={language} go={go} />;
      case "events": return <Events language={language} go={go} />;
      case "review": return <Review language={language} onDone={back} />;
      case "prepare": return <Prepare id={route.situation} language={language} onBack={back} />;
      case "listen": return <Listen key={language} language={language} microphone={microphone} />;
      case "words": return <WordsTab language={language} go={go} />;
      case "me": return <Me language={language} go={go} />;
    }
  };
  return (
    <SafeAreaProvider>
      <StatusBar style={dark ? "light" : "dark"} />
      <SafeAreaView style={{ flex: 1, backgroundColor: dark ? captions : colour.white }}>
        <View style={{ flex: 1 }} key={route.to}>{screen()}</View>
        {isTab(route.to) ? (
          <View style={styles.tabs} accessibilityRole="tablist">
            {TABS.map((tab) => (
              <Pressable key={tab} onPress={() => go({ to: tab })} accessibilityRole="tab" accessibilityLabel={t[tab]} accessibilityState={{ selected: tab === route.to }} style={[styles.tab, tab === route.to && styles.active]}>
                <Text bold={tab === route.to} numberOfLines={1} style={{ fontSize: text.small, color: tab === route.to ? colour.lake : colour.quiet }}>{t[tab]}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", backgroundColor: colour.white, borderTopWidth: 1, borderColor: colour.divider },
  tab: { flex: 1, minHeight: touch.min, alignItems: "center", justifyContent: "center", paddingHorizontal: space[0] / 2, borderTopWidth: 3, borderColor: "transparent" },
  active: { borderColor: colour.lake },
});
