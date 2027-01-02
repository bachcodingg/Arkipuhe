import { Directory, File } from "expo-file-system";
import { useState } from "react";
import type { Language } from "../../src/help/explain.ts";
import { readBackup, type Backup } from "../../src/study/backup.ts";
import { day } from "../../src/study/day.ts";
import type { Go } from "./App";
import { LevelSwitch } from "./Level";
import { get, set, useStored } from "./store";
import { Button, Card, Heading, Page, Quiet, Text, Title } from "./ui";
import { fill, WORDS } from "./words";

const NAMES: Record<Language, string> = { en: "English", vi: "Tiếng Việt", ru: "Русский" };

export function Me({ language, go }: { language: Language; go: Go }) {
  const t = WORDS[language], levels = useStored("levels");
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<Backup>();

  const save = async () => {
    setMessage("");
    // The user can also close the folder screen without choosing. That is not a failure.
    const folder = await Directory.pickDirectoryAsync().catch(() => undefined);
    if (!folder) return;
    try {
      const backup: Backup = { app: "arkipuhe", version: 1, made: day(), words: get("words"), progress: get("progress"), levels: get("levels") };
      await folder.createFile(`arkipuhe-${backup.made}.json`, "application/json").write(JSON.stringify(backup));
      setMessage(t.backupSaved);
    } catch {
      setMessage(t.backupFailed);
    }
  };
  const open = async () => {
    setMessage("");
    const picked = await File.pickFileAsync({ mimeTypes: ["application/json", "application/octet-stream", "text/plain"] }).catch(() => undefined);
    if (!picked || picked.canceled) return;
    const backup = readBackup(await picked.result.text().catch(() => ""));
    setFound(backup);
    if (!backup) setMessage(t.backupBad);
  };
  const replace = () => {
    set("words", found!.words);
    set("progress", found!.progress);
    set("levels", found!.levels);
    setFound(undefined);
    setMessage(t.backupLoaded);
  };
  return (
    <Page>
      <Title>{t.me}</Title>
      <Card>
        <LevelSwitch label={t.levelListening} level={levels.listening} onChange={(listening) => set("levels", { ...levels, listening })} />
        <LevelSwitch label={t.levelReading} level={levels.reading} onChange={(reading) => set("levels", { ...levels, reading })} />
        <Quiet>{t.levelCheck}</Quiet>
        <Button label={t.startCheck} onPress={() => go({ to: "check", from: "me" })} />
      </Card>
      <Card><Heading>{t.language}</Heading><Text>{NAMES[language]}</Text><Button label={t.change} onPress={() => go({ to: "language", from: "me" })} /></Card>
      <Card><Heading>{t.privateTitle}</Heading><Text>{t.privateText}</Text></Card>
      <Card>
        <Heading>{t.backup}</Heading>
        <Text>{t.backupText}</Text>
        {found ? <>
          <Text bold>{fill(t.replaceText, { n: found.words.length })}</Text>
          <Button kind="main" label={t.replace} onPress={replace} />
          <Button label={t.notNow} onPress={() => setFound(undefined)} />
        </> : <>
          <Button label={t.saveBackup} onPress={() => void save()} />
          <Button label={t.loadBackup} onPress={() => void open()} />
        </>}
        {message ? <Text bold accessibilityLiveRegion="polite">{message}</Text> : null}
      </Card>
    </Page>
  );
}
