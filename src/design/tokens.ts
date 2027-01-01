/** The visual system. The app and the design pages both read these values. */
export const colour = {
  lake: "#004A9F", // main colour, caption background
  lakeDark: "#00316E", // caption background in the dark theme
  cloudberry: "#FFC27A", // changed words; nothing else uses it during captions
  ink: "#101C2C",
  quiet: "#4C5B6E",
  white: "#FFFFFF",
  mist: "#E9F1FB", // cards
  older: "#B8CDE8", // earlier sentences on lake
  right: "#1B7A4B", // always with a tick
  wrong: "#B3261E", // always with a cross
  outline: "#6F7F94", // borders of things you can tap
  divider: "#CBD8E8", // decoration only
} as const;

/** sp. The user can move the caption between min and max. */
export const text = { caption: 30, captionMin: 24, captionMax: 44, title: 28, heading: 20, body: 17, small: 14 } as const;
/** dp */
export const space = [8, 16, 24, 32, 40, 48] as const;
export const radius = { control: 14, card: 20 } as const;
export const touch = { min: 48, main: 64 } as const;
/** ms. Use 0 when the phone asks for reduced motion. */
export const motion = { newSentence: 200 } as const;
export const font = {
  latin: "Atkinson Hyperlegible",
  // Russian and Ukrainian also need Noto: the original Atkinson Hyperlegible has no Cyrillic.
  other: "Noto Sans",
} as const;

type Colour = keyof typeof colour;
/** Every pair the app may use. WCAG asks 4.5 for text and 3 for borders and icons. */
export const pairs: { front: Colour; back: Colour; minimum: 4.5 | 3; use: string }[] = [
  { front: "white", back: "lake", minimum: 4.5, use: "Captions" },
  { front: "white", back: "lakeDark", minimum: 4.5, use: "Captions, dark theme" },
  { front: "older", back: "lake", minimum: 4.5, use: "Earlier sentences" },
  { front: "older", back: "lakeDark", minimum: 4.5, use: "Earlier sentences, dark theme" },
  { front: "ink", back: "cloudberry", minimum: 4.5, use: "Changed words" },
  { front: "cloudberry", back: "lake", minimum: 3, use: "Edge of the orange mark" },
  { front: "ink", back: "white", minimum: 4.5, use: "Text" },
  { front: "ink", back: "mist", minimum: 4.5, use: "Text on cards" },
  { front: "quiet", back: "white", minimum: 4.5, use: "Quiet text" },
  { front: "quiet", back: "mist", minimum: 4.5, use: "Quiet text on cards" },
  { front: "lake", back: "white", minimum: 4.5, use: "Links and active tab" },
  { front: "right", back: "white", minimum: 4.5, use: "Right answer" },
  { front: "wrong", back: "white", minimum: 4.5, use: "Wrong answer and errors" },
  { front: "outline", back: "white", minimum: 3, use: "Borders of controls" },
];

const channel = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export function toCss(): string {
  const lines = [
    ...Object.entries(colour).map(([k, v]) => [k, v]),
    ...Object.entries(text).map(([k, v]) => [`text-${k}`, `${v}px`]),
    ...space.map((v, i) => [`space-${i + 1}`, `${v}px`]),
    ...Object.entries(radius).map(([k, v]) => [`radius-${k}`, `${v}px`]),
    ...Object.entries(touch).map(([k, v]) => [`touch-${k}`, `${v}px`]),
    ["motion-new-sentence", `${motion.newSentence}ms`],
    ["font", `"${font.latin}", "${font.other}", sans-serif`],
  ].map(([k, v]) => `  --${k!.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${v};`);
  return `/* Generated from src/design/tokens.ts by "npm run tokens". Do not edit. */\n:root {\n${lines.join("\n")}\n}\n`;
}
