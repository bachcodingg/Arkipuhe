import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text as Plain, useColorScheme, View, type TextProps } from "react-native";
import { colour, radius, space, text, touch } from "../../src/design/tokens.ts";

export { colour, radius, space, text, touch };
export const useCaptionColour = () => (useColorScheme() === "dark" ? colour.lakeDark : colour.lake);

/** Atkinson Hyperlegible has no Cyrillic and lacks some Vietnamese letters, so those use Noto Sans. */
const needsNoto = (content: ReactNode) => /[\u0400-\u04FF\u0102\u0103\u0110\u0111\u01A0-\u01B0\u1EA0-\u1EF9]/.test([content].flat().join(""));

export function Text({ bold, style, children, ...rest }: TextProps & { bold?: boolean }) {
  const family = needsNoto(children) ? (bold ? "NotoSans_700Bold" : "NotoSans_400Regular") : bold ? "AtkinsonHyperlegible_700Bold" : "AtkinsonHyperlegible_400Regular";
  return <Plain {...rest} style={[{ fontFamily: family, fontSize: text.body, color: colour.ink }, style]}>{children}</Plain>;
}

type Kind = "main" | "plain" | "white" | "outline" | "right" | "wrong";
const looks: Record<Kind, { back: string; front: string; border: string }> = {
  main: { back: colour.lake, front: colour.white, border: colour.lake },
  plain: { back: colour.white, front: colour.ink, border: colour.outline },
  white: { back: colour.white, front: colour.lake, border: colour.white },
  outline: { back: "transparent", front: colour.white, border: colour.older },
  right: { back: colour.white, front: colour.right, border: colour.right },
  wrong: { back: colour.white, front: colour.wrong, border: colour.wrong },
};

export function Button({ label, onPress, kind = "plain", grow, off, name }: {
  label: string; onPress: () => void; kind?: Kind; grow?: boolean; off?: boolean; name?: string;
}) {
  const look = looks[kind];
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={name ?? label} accessibilityState={{ disabled: !!off }}
      style={({ pressed }) => [styles.button, { backgroundColor: look.back, borderColor: look.border, opacity: pressed ? 0.75 : 1 },
        (kind === "main" || kind === "white") && { minHeight: touch.main }, grow && { flex: 1 }]}>
      <Text bold style={{ color: look.front, textAlign: "center" }}>{label}</Text>
    </Pressable>
  );
}

export const Page = ({ children }: { children: ReactNode }) => <ScrollView contentContainerStyle={styles.page}>{children}</ScrollView>;
export const Card = ({ children }: { children: ReactNode }) => <View style={styles.card}>{children}</View>;
export const Title = ({ children }: { children: ReactNode }) => <Text bold style={{ fontSize: text.title }} accessibilityRole="header">{children}</Text>;
export const Heading = ({ children }: { children: ReactNode }) => <Text bold style={{ fontSize: text.heading }} accessibilityRole="header">{children}</Text>;
export const Quiet = ({ children }: { children: ReactNode }) => <Text style={{ color: colour.quiet }}>{children}</Text>;

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: space[2], gap: space[1] },
  card: { backgroundColor: colour.mist, borderRadius: radius.card, padding: space[1], gap: space[0] },
  button: { minHeight: touch.min, paddingHorizontal: space[1], paddingVertical: space[0], borderRadius: radius.control, borderWidth: 1, justifyContent: "center" },
});
