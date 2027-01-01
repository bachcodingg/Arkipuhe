import { AtkinsonHyperlegible_400Regular } from "@expo-google-fonts/atkinson-hyperlegible/400Regular";
import { AtkinsonHyperlegible_700Bold } from "@expo-google-fonts/atkinson-hyperlegible/700Bold";
import { NotoSans_400Regular } from "@expo-google-fonts/noto-sans/400Regular";
import { NotoSans_700Bold } from "@expo-google-fonts/noto-sans/700Bold";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, PermissionsAndroid, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { LANGUAGES, type Language } from "../../src/help/explain.ts";
import { Speech } from "../modules/speech";
import { Listen } from "./Listen";
import { Button, colour, space, Text, text, useCaptionColour } from "./ui";
import { WORDS } from "./words";

const NAMES: Record<Language, string> = { en: "English", vi: "Tiếng Việt", ru: "Русский" };
const RECORD = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO!;
type Screen = "language" | "microphone" | "listen";

export function App() {
  const [fonts, fontProblem] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, NotoSans_400Regular, NotoSans_700Bold });
  const [language, setLanguage] = useState<Language>(() => LANGUAGES.find((l) => l === Speech.read("language")) ?? "en");
  const [screen, setScreen] = useState<Screen>(() => (Speech.read("started") ? "listen" : "language"));
  const [microphone, setMicrophone] = useState(false);
  const background = useCaptionColour();

  // The permission can also change in the phone's settings while the app is in the background.
  useEffect(() => {
    const check = () => void PermissionsAndroid.check(RECORD).then(setMicrophone);
    check();
    const watch = AppState.addEventListener("change", (now) => { if (now === "active") check(); });
    return () => watch.remove();
  }, []);

  const t = WORDS[language];
  const start = () => { Speech.write("started", "yes"); setScreen("listen"); };
  const allow = async () => {
    setMicrophone((await PermissionsAndroid.request(RECORD)) === PermissionsAndroid.RESULTS.GRANTED);
    start();
  };
  const choose = (l: Language) => { setLanguage(l); Speech.write("language", l); };
  if (!fonts && !fontProblem) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={screen === "listen" ? "light" : "dark"} />
      <SafeAreaView style={{ flex: 1, backgroundColor: screen === "listen" ? background : colour.white }}>
        {screen === "listen" ? <Listen key={language} language={language} microphone={microphone} onLanguage={() => setScreen("language")} /> : (
          <ScrollView contentContainerStyle={styles.page}>
            {screen === "language" ? <>
              <Text bold style={styles.title} accessibilityRole="header">{t.chooseLanguage}</Text>
              <Text style={{ color: colour.quiet }}>{t.languageWhy}</Text>
              {LANGUAGES.map((l) => <Button key={l} label={NAMES[l]} kind={l === language ? "main" : "plain"} onPress={() => choose(l)} />)}
              <View style={{ flex: 1 }} />
              <Button kind="main" label={t.next} onPress={() => setScreen(microphone ? "listen" : "microphone")} />
            </> : <>
              <Text bold style={styles.title} accessibilityRole="header">{t.microphoneTitle}</Text>
              <Text>{t.microphoneWhy}</Text>
              <View style={styles.card}><Text bold>{t.privateTitle}</Text><Text>{t.privateText}</Text></View>
              <View style={styles.card}><Text bold>{t.askTitle}</Text><Text>{t.askText}</Text></View>
              <Text style={{ color: colour.quiet }}>{t.professional}</Text>
              <View style={{ flex: 1 }} />
              <Button kind="main" label={t.allow} onPress={() => void allow()} />
              <Button label={t.type} onPress={start} />
            </>}
          </ScrollView>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: space[2], gap: space[1] },
  title: { fontSize: text.title },
  card: { backgroundColor: colour.mist, borderRadius: 20, padding: space[1], gap: 4 },
});
