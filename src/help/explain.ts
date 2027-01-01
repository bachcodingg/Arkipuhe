import type { WordPair } from "../normaliser/index.ts";

export const LANGUAGES = ["en", "vi", "ru"] as const;
export type Language = (typeof LANGUAGES)[number];
type Text = Record<Language, string>;

/** One sentence per rule of spoken Finnish. The same answer serves every word the rule changed. */
export const RULES: Record<string, Text> = {
  "question-ksä": {
    en: "The question ending -ko and the word sinä melt together into -ksä or -tsä.",
    vi: "Đuôi câu hỏi -ko và từ sinä nhập lại thành -ksä hoặc -tsä.",
    ru: "Вопросительное окончание -ko и слово sinä сливаются в -ksä или -tsä.",
  },
  "question-ks": {
    en: "In speech, the question ending -ko is often just -ks.",
    vi: "Khi nói, đuôi câu hỏi -ko thường rút gọn thành -ks.",
    ru: "В речи вопросительное окончание -ko часто сокращается до -ks.",
  },
  "question-short": {
    en: "The verb is shortened before the question ending -ko.",
    vi: "Động từ được rút ngắn trước đuôi câu hỏi -ko.",
    ru: "Глагол сокращается перед вопросительным окончанием -ko.",
  },
  "question-dropped-ko": {
    en: "The question ending -ko is left out. The tone makes it a question.",
    vi: "Đuôi câu hỏi -ko bị bỏ. Ngữ điệu cho biết đây là câu hỏi.",
    ru: "Окончание -ko пропущено. На вопрос указывает интонация.",
  },
  "we-passive": {
    en: "With me (we), speech uses the passive form: me mennään is me menemme.",
    vi: "Với me (chúng tôi), văn nói dùng dạng bị động: me mennään là me menemme.",
    ru: "С me (мы) в речи ставят пассив: me mennään значит me menemme.",
  },
  possessive: {
    en: "Speech drops the ending that shows whose it is: mun auto is minun autoni.",
    vi: "Văn nói bỏ đuôi sở hữu: mun auto là minun autoni.",
    ru: "В речи опускают притяжательный суффикс: mun auto значит minun autoni.",
  },
  "merged-no": {
    en: "En and minä melt together into emmä.",
    vi: "En và minä nhập lại thành emmä.",
    ru: "En и minä сливаются в emmä.",
  },
  "lost-final-a": {
    en: "The last a or ä is left out: -lta becomes -lt and -sta becomes -st.",
    vi: "Chữ a hoặc ä cuối bị bỏ: -lta thành -lt, -sta thành -st.",
    ru: "Последняя a или ä пропадает: -lta становится -lt, а -sta становится -st.",
  },
  "lost-final-la": {
    en: "The ending -lla is shortened to -l.",
    vi: "Đuôi -lla rút ngắn thành -l.",
    ru: "Окончание -lla сокращается до -l.",
  },
  "lost-d-number": {
    en: "The d disappears: kahdeksan becomes kaheksan, yhdeksän becomes yheksän.",
    vi: "Chữ d biến mất: kahdeksan thành kaheksan, yhdeksän thành yheksän.",
    ru: "Звук d пропадает: kahdeksan звучит как kaheksan, yhdeksän как yheksän.",
  },
  "short-tens": {
    en: "Kymmentä, which makes the tens, is shortened to -kyt.",
    vi: "Kymmentä (hàng chục) rút ngắn thành -kyt.",
    ru: "Kymmentä в названиях десятков сокращается до -kyt.",
  },
  "lost-si": {
    en: "The last i is left out: -ksi becomes -ks.",
    vi: "Chữ i cuối bị bỏ: -ksi thành -ks.",
    ru: "Последняя i пропадает: -ksi становится -ks.",
  },
  "conditional-i": {
    en: "The last i of would-forms is left out: olisi becomes olis.",
    vi: "Chữ i cuối của thể điều kiện bị bỏ: olisi thành olis.",
    ru: "В условном наклонении пропадает последняя i: olisi становится olis.",
  },
  "participle-t": {
    en: "The last t is silent: ollut sounds like ollu.",
    vi: "Chữ t cuối không được phát âm: ollut nghe như ollu.",
    ru: "Последняя t не слышна: ollut звучит как ollu.",
  },
  "ea-to-ee": {
    en: "The sounds ea and eä turn into ee: vaikea becomes vaikee.",
    vi: "Âm ea và eä chuyển thành ee: vaikea thành vaikee.",
    ru: "Сочетания ea и eä превращаются в ee: vaikea становится vaikee.",
  },
  "nen-i": {
    en: "The i before -nen is left out: punainen becomes punanen.",
    vi: "Chữ i trước -nen bị bỏ: punainen thành punanen.",
    ru: "Звук i перед -nen пропадает: punainen становится punanen.",
  },
  "want-vowel": {
    en: "Haluaisin is shortened to haluisin.",
    vi: "Haluaisin rút ngắn thành haluisin.",
    ru: "Haluaisin сокращается до haluisin.",
  },
  word: {
    en: "This is the everyday short form of the standard word.",
    vi: "Đây là dạng nói ngắn gọn hằng ngày của từ chuẩn.",
    ru: "Это обычная разговорная форма литературного слова.",
  },
  learned: {
    en: "This is how the word often sounds in speech. The app worked out the standard form by itself.",
    vi: "Từ này thường được nói như vậy. Ứng dụng tự suy ra dạng chuẩn.",
    ru: "Так это слово часто звучит в речи. Литературную форму приложение определило само.",
  },
};

/** The rule to show for a word, or nothing when the word is already standard. */
export function explain(pair: Pick<WordPair, "changed" | "rules">, language: Language): string | undefined {
  if (!pair.changed) return undefined;
  return pair.rules.map((rule) => RULES[rule]?.[language]).filter(Boolean).join(" ") || RULES.learned![language];
}
