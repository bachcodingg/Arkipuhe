import { LANGUAGES, RULES, type Language } from "../help/explain.ts";

/** Why an answer is right: key|English|Vietnamese|Russian. Spoken forms reuse the rules in help/explain.ts. */
const table = `
word-meaning|Only this word gives the meaning.|Chỉ từ này mới đúng nghĩa.|Только это слово подходит по смыслу.
negative|After en, et, ei the verb has no personal ending.|Sau en, et, ei, động từ không có đuôi chỉ ngôi.|После en, et, ei глагол без личного окончания.
negative-past|In the negative past, the verb ends in -nut or -nyt. Speech drops the t.|Phủ định quá khứ dùng đuôi -nut, -nyt. Khi nói thường bỏ t.|В отрицании прошедшего времени глагол на -nut, -nyt. В речи t выпадает.
verb-person|The verb ending shows who: mä -n, sä -t.|Đuôi động từ cho biết ai: mä -n, sä -t.|Окончание глагола показывает лицо: mä -n, sä -t.
past|This is the past form of the verb.|Đây là dạng quá khứ của động từ.|Это прошедшее время глагола.
perfect|On or ei oo with -nut, -nyt tells what has happened by now.|On với đuôi -nut, -nyt nói việc đã xảy ra cho đến nay.|On с формой на -nut, -nyt говорит о том, что уже произошло.
conditional|-isi- means would. Mä haluaisin is a polite way to ask.|-isi- nghĩa là “sẽ, muốn” giả định. Mä haluaisin là cách nói lịch sự.|-isi- значит «бы». Mä haluaisin звучит вежливо.
passive|The passive does not say who does it: -taan, -ttiin.|Dạng bị động không nói ai làm: -taan, -ttiin.|Пассив не называет, кто делает: -taan, -ttiin.
infinitive|After voi, pitää, haluu and on vaikee, use the basic form.|Sau voi, pitää, haluu, on vaikee, dùng dạng nguyên mẫu.|После voi, pitää, haluu, on vaikee нужен инфинитив.
to-maan|Some verbs, such as joutua and pyytää, take -maan or -mään.|Một số động từ như joutua, pyytää đi với -maan, -mään.|Некоторые глаголы, например joutua и pyytää, требуют -maan, -mään.
by-malla|-malla, -mällä tells how: by doing something.|-malla, -mällä cho biết cách thức: bằng cách làm gì.|-malla, -mällä отвечает на вопрос «каким образом».
object|A whole thing that gets done or needed takes -n. With a command or “I have”, it stays basic.|Tân ngữ trọn vẹn có đuôi -n. Với mệnh lệnh hoặc “tôi có” thì giữ nguyên.|Целый объект получает -n. После приказа и «у меня есть» форма не меняется.
partitive-number|After a number bigger than one, the noun is in the partitive: -a, -ta.|Sau số lớn hơn một, danh từ ở partitiivi: -a, -ta.|После числа больше одного нужен партитив: -a, -ta.
partitive-negative|In a negative sentence, the thing is in the partitive: -a, -ta.|Trong câu phủ định, tân ngữ ở partitiivi: -a, -ta.|В отрицании объект стоит в партитиве: -a, -ta.
partitive-verb|This verb always takes the partitive.|Động từ này luôn đi với partitiivi.|Этот глагол всегда требует партитива.
partitive-amount|After paljon or vähän, use the partitive. Several things: -ia, -ja.|Sau paljon, vähän dùng partitiivi. Số nhiều: -ia, -ja.|После paljon и vähän нужен партитив. Во множественном: -ia, -ja.
possessive|After mun or sun, speech uses the basic form with no extra ending.|Sau mun, sun, văn nói dùng dạng gốc, không thêm đuôi.|После mun и sun в речи слово стоит в основной форме.
owner-n|The owner takes -n: Kelan päätös.|Chủ sở hữu có đuôi -n: Kelan päätös.|Владелец получает -n: Kelan päätös.
genitive-post|Before aikana and kanssa, the word takes -n.|Trước aikana, kanssa, từ có đuôi -n.|Перед aikana и kanssa слово получает -n.
in|-ssa, -ssä means in or at a place.|-ssa, -ssä nghĩa là ở trong, ở tại.|-ssa, -ssä значит «внутри, в».
into|This form means into or to: -an, -en, -in, or a long vowel and n.|Dạng này nghĩa là vào, đến: -an, -en, -in.|Эта форма значит «куда»: -an, -en, -in.
visit-lla|Some places take -lla, -llä, such as poliisilaitos and asema.|Một số nơi dùng -lla, -llä, như poliisilaitos, asema.|Некоторые места требуют -lla, -llä: poliisilaitos, asema.
about-sta|-sta, -stä can mean about something.|-sta, -stä có thể nghĩa là “về việc gì”.|-sta, -stä может значить «о чём».
since|With lähtien, since is -sta, -stä.|Với lähtien, “từ khi” là -sta, -stä.|С lähtien «с какого времени» — это -sta, -stä.
thanks-sta|You thank someone for something with -sta, -stä.|Cảm ơn vì điều gì dùng -sta, -stä.|Благодарят за что-то с -sta, -stä.
clock-lta|At a clock time is -lta, -ltä: kuudelta.|Vào lúc mấy giờ dùng -lta, -ltä: kuudelta.|Во сколько — это -lta, -ltä: kuudelta.
day-na|On a day is -na: perjantaina.|Vào ngày nào dùng -na: perjantaina.|В какой день — это -na: perjantaina.
time-lla|Parts of the day take -lla, -llä: illalla, aamulla.|Buổi trong ngày dùng -lla, -llä: illalla, aamulla.|Части суток: -lla, -llä, например illalla, aamulla.
half-hour|Puol kolme is half past two: half of the way to three.|Puol kolme là hai rưỡi: còn nửa tiếng đến ba giờ.|Puol kolme — это половина третьего.
duration|How long: the time stays in the basic form, kolme vuotta.|Bao lâu: thời gian giữ dạng gốc, kolme vuotta.|Как долго: время в основной форме, kolme vuotta.
ordinal|Dates use ordinal numbers: toinen, viidestoista.|Ngày tháng dùng số thứ tự: toinen, viidestoista.|Даты называют порядковыми числами: toinen, viidestoista.
comparative|-mpi and -mmin compare: more than.|-mpi và -mmin dùng để so sánh: hơn.|-mpi и -mmin — сравнение: «более».
adjective|With on, what something is like stays in the basic form.|Sau on, tính từ giữ dạng gốc.|После on прилагательное стоит в основной форме.
agreement|The describing word takes the same ending as the noun.|Từ bổ nghĩa có cùng đuôi với danh từ.|Определение получает то же окончание, что и существительное.
become|Hänestä tuli needs the basic form.|Sau hänestä tuli dùng dạng gốc.|После hänestä tuli нужна основная форма.
become-ksi|A change into something is -ksi. Speech says -ks.|Trở thành gì dùng -ksi. Khi nói là -ks.|Превращение во что-то: -ksi. В речи -ks.
as-na|-na, -nä means as: working as a nurse.|-na, -nä nghĩa là “với vai trò”: làm y tá.|-na, -nä значит «в роли кого».
allergic-lle|Allerginen takes -lle.|Allerginen đi với -lle.|Allerginen требует -lle.
before-after|Ennen is before and takes the partitive. Jälkeen comes after its word.|Ennen là trước và đi với partitiivi. Jälkeen đứng sau từ.|Ennen — «до» и требует партитива. Jälkeen стоит после слова.
without|Ilman takes the partitive.|Ilman đi với partitiivi.|Ilman требует партитива.
linking|This small word joins the two parts and gives the reason or the time.|Từ nối này gắn hai vế, chỉ lý do hoặc thời gian.|Этот союз связывает части и показывает причину или время.
relative|Speech often says missä where the standard is jossa.|Văn nói hay dùng missä thay cho jossa.|В речи часто говорят missä вместо jossa.
idiom|This is a fixed phrase. Learn it as a whole.|Đây là cụm cố định. Hãy học cả cụm.|Это устойчивое выражение. Запомните его целиком.
tone|This small word changes the tone more than the meaning.|Từ nhỏ này đổi giọng điệu hơn là đổi nghĩa.|Это слово меняет скорее тон, чем смысл.
look-alike|These verbs look alike. One does something, the other happens by itself.|Các động từ này giống nhau. Một bên là làm gì, bên kia là tự xảy ra.|Глаголы похожи. Один значит «делать что-то», другой — «происходить само».
region-west|Sää is used for sinä in the west, for example in Tampere and Turku.|Miền tây, như Tampere và Turku, nói sää thay cho sinä.|На западе, например в Тампере и Турку, вместо sinä говорят sää.
region-east|The east says mie, sie, myö, työ, hyö for I, you, we, you, they.|Miền đông nói mie, sie, myö, työ, hyö: tôi, bạn, chúng tôi, các bạn, họ.|На востоке говорят mie, sie, myö, työ, hyö: я, ты, мы, вы, они.
`;

export const GRAMMAR: Record<string, Record<Language, string>> = Object.fromEntries(table.trim().split("\n").map((line) => {
  const [key, ...texts] = line.split("|");
  return [key!, Object.fromEntries(LANGUAGES.map((l, i) => [l, texts[i]!])) as Record<Language, string>];
}));

export const why = (key: string, language: Language): string => (GRAMMAR[key] ?? RULES[key])?.[language] ?? "";
