// Clickable prototype for the six tasks in docs/flows.md. Sample text only, no speech recognition.
const phone = document.getElementById("phone");
const say = (text, rate = 1) => {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fi-FI"; u.rate = rate;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
};

const conversation = [
  { words: [["Moi,"], ["istu"], ["alas."]], english: "Hi, sit down." },
  { words: [["Tuuksä", "tuletko sinä"], ["huomen", "huomenna"], ["kaheksalt?", "kahdeksalta", "unsure"]], english: "Are you coming tomorrow at eight?" },
  { words: [["Ooksä", "oletko sinä"], ["käyny", "käynyt"], ["täällä"], ["ennen?"]], english: "Have you been here before?" },
];
const help = {
  "kaheksalt?": ["kahdeksa + lta", "at eight o’clock", "Two sounds disappear in speech: the d and the last a. The same happens in yheksält, at nine."],
  "Tuuksä": ["tulet + ko + sinä", "are you coming", "The question ending -ko and the word sinä merge into -ksä."],
  "huomen": ["huomenna", "tomorrow", "The ending -na is left out in speech."],
  "Ooksä": ["olet + ko + sinä", "have you, are you", "Olet becomes oot or oo, and -ko sinä becomes -ksä."],
  "käyny": ["käynyt", "been, visited", "The last t is silent in most speech."],
};
const prepare = [
  ["Sattuuks tähän?", "Sattuuko tähän?", "Does it hurt here?"], ["Avaaksä suun?", "Avaatko sinä suun?", "Will you open your mouth?"],
  ["Ooksä käyny täällä ennen?", "Oletko sinä käynyt täällä ennen?", "Have you been here before?"], ["Mä laitan puudutuksen.", "Minä laitan puudutuksen.", "I will give you an anaesthetic."],
  ["Nyt saattaa vähän vihlasta.", "Nyt saattaa vähän vihlaista.", "This may sting a little."], ["Voit huuhtoo suun.", "Voit huuhtoa suun.", "You can rinse your mouth."],
  ["Täs on reikä.", "Tässä on reikä.", "There is a cavity here."], ["Varataan uus aika.", "Varataan uusi aika.", "Let’s book a new time."],
  ["Maksaks sä kortilla?", "Maksatko sinä kortilla?", "Are you paying by card?"], ["Ei saa syyä tuntiin.", "Ei saa syödä tuntiin.", "Do not eat for an hour."],
];
const cards = [
  ["Voiksä tulla ___?", ["torstain", "torstaina", "torstaista"], 1, "Days take -na when something happens on that day: torstaina."],
  ["Mä ___ bussilla.", ["tuun", "oon", "meet"], 0, "Mä tuun is minä tulen, I am coming."],
  ["___ tähän?", ["Sattuuks", "Sattuvat", "Satu"], 0, "-ks is a short form of the question ending -ko."],
  ["Kauppa menee kiinni ___.", ["yheksän", "yheksält", "yhdessä"], 1, "Yheksält is yhdeksältä, at nine."],
  ["Mulla on ___ lasta.", ["kaks", "kakku", "kaksin"], 0, "Kaks is kaksi, two."],
  ["Mä en ___.", ["tiiä", "tiiät", "tiiän"], 0, "After en the verb loses its ending: en tiiä, I don’t know."],
  ["___ sä väsyny?", ["Onko", "Ootko", "Oonko"], 1, "Ootko sä is oletko sinä, are you."],
  ["Me ___ kuudelta.", ["nähään", "nähnyt", "näkö"], 0, "In speech, me nähään means we see each other."],
];

const fresh = () => ({ screen: "language", language: "English", level: "A2", said: 1, paused: false, word: null, card: 0, answer: null, saved: [], detail: false, confirmed: false, size: 30, typed: false });
let state = fresh(), log = [], started = performance.now();

const button = (text, go, cls = "", extra = "") => `<button class="${cls}" data-go="${go}" ${extra}>${text}</button>`;
const tabs = (now) => `<nav aria-label="Main">${["Today", "Listen", "Words", "Me"].map((t) => button(t, t.toLowerCase(), "", t === now ? 'aria-current="page"' : "")).join("")}</nav>`;
const caption = (line, tap = true) => `<div class="words">${line.words.map(([w, std, unsure]) =>
  `<button ${tap && help[w] ? `data-go="word:${w}"` : "tabindex=-1"} aria-label="${w}${std ? `, standard ${std}` : ""}${unsure ? ", not sure" : ""}"><span class="${unsure ?? ""}">${w}</span>${std ? `<small>${std}</small>` : ""}</button>`).join("")}</div>`;

const screens = {
  language: () => `<div class="screen"><h1>Choose your language</h1><p class="quiet">The app uses it for menus and translations. This prototype is in English only.</p>
    ${["English", "Русский", "Tiếng Việt"].map((l) => button(l, `set-language:${l}`, state.language === l ? "chosen" : "")).join("")}<p class="quiet">9 more come later</p>${button("Continue", "level", "main push")}</div>`,
  level: () => `<div class="screen"><h1>How much Finnish do you understand?</h1><p>Answer 20 short questions, about 5 minutes. The level is an estimate, not a certificate.</p>${button("Start the check", "check", "main")}
    <p class="quiet">Or choose yourself. You can change it any time.</p>${[["A1", "A few words"], ["A2", "Everyday things"], ["B1", "Most of daily life"], ["B2", "Nearly everything"]].map(([l, t]) => button(`${l}, ${t}`, `set-level:${l}`, state.level === l ? "chosen" : "")).join("")}
    ${button(`Skip the check, use ${state.level}`, "microphone", "push")}</div>`,
  check: () => `<div class="screen"><h1>The level check is not part of this prototype</h1><p>In the app, 20 questions come here.</p>${button("Go back", "level", "main push")}</div>`,
  microphone: () => `<div class="screen"><h1>Arkipuhe needs your microphone</h1><p>It turns the Finnish around you into text.</p><div class="card"><b>Private mode is on</b><p>Captions stay on this phone. No sound is saved.</p></div>
    <div class="card"><b>Ask first</b><p>Tell the other person before you caption them.</p></div>${button("Allow the microphone", "today", "main push")}${button("Not now, I will type", "today")}</div>`,
  today: () => `<div class="screen"><div><p class="quiet">Tuesday 5 January</p><h1>Dentist at 14:30</h1></div>
    <div class="card blue"><p>Ten sentences you will probably hear</p><h2>Sattuuks tähän?</h2><p class="quiet">Does it hurt here?</p>${button("Prepare, 3 min", "prepare", "main")}</div>
    ${button("Listen now", "listen", "listen")}<div class="card"><div class="row"><div class="grow"><h2>Daily review</h2><p class="quiet">8 sentences, about 4 min</p></div>${button("Start", "review", "main")}</div></div></div>${tabs("Today")}`,
  prepare: () => `<div class="screen"><p class="quiet">Dentist at 14:30</p><h1>You will probably hear</h1>${prepare.map(([a, b, c], i) => `<button class="sentence" data-go="play:${i}"><b>▷ ${a}</b><span>${b}</span><span class="quiet">${c}</span></button>`).join("")}${button("Play all ten", "play-all", "main")}${button("Back to Today", "today")}</div>`,
  listen: () => {
    const now = conversation[state.said], before = conversation[state.said - 1];
    return `<div class="screen blue" style="--caption:${state.size}px"><div class="row"><b>${state.level}</b><span class="grow"></span><span>On this phone only</span></div>
      ${before ? `<div class="older"><b>${before.words.map(([w]) => w).join(" ")}</b><p>${before.english}</p></div>` : ""}<div class="new">${caption(now)}<p style="margin-top:16px;font-size:20px">${now.english}</p></div>
      <p class="quiet push">${state.paused ? "Paused" : "Dotted word: not sure. Tap to check."}</p><div class="row">${button(state.paused ? "Continue" : "Pause", "pause", "main grow")}${button("Talk", "talk", "line grow")}${button("Aa", "size", "line", 'aria-label="Text size"')}</div></div>${tabs("Listen")}`;
  },
  word: () => { const [parts, meaning, rule] = help[state.word], plain = state.word.replace("?", ""), line = conversation.find((l) => l.words.some(([w]) => w === state.word)), standard = line.words.find(([w]) => w === state.word)[1];
    return `<div class="screen blue">${caption(line, false)}</div><div class="sheet"><p class="quiet">You heard</p><h1>${plain.toLowerCase()}</h1><div class="card"><b>${parts}</b><p>${meaning}</p></div><p>${rule}</p>
      <div class="row">${button("▷ Spoken", `say:${plain}`, "grow")}${button("▷ Standard", `say:${standard}`, "grow")}</div>${state.saved.includes(plain) ? `<button class="right" disabled>Saved to your words ✓</button>` : button("Save to my words", `save:${plain}`, "main")}${button("Close", "listen")}</div>`; },
  talk: () => `<div class="screen blue flip"><p class="quiet">Suomi</p><h1>${state.detail ? "Voinko siirtää ajan torstaille kello 15?" : "Hetki, hän puhuu."}</h1>${state.confirmed ? `<p>Joo, torstai kello 15 käy hyvin.</p>` : ""}${button("Vastaa", "reply", "main push")}</div>
    ${state.detail ? `<div class="detail row"><div class="grow"><h1>Thu 15:00</h1><p>Both sides see this time</p></div>${state.confirmed ? "<b>Confirmed ✓</b>" : button("✓ Right", "confirm")}</div>` : ""}
    <div class="screen"><p class="quiet">English</p><h2>${state.detail ? "Can I move the appointment to Thursday at 3 pm?" : "Tap Speak and say your question."}</h2>${button("Speak", "speak", "main push")}${button("Back to Listen", "listen")}</div>`,
  review: () => { if (state.card >= cards.length) return `<div class="screen"><h1>Done for today</h1><p>You answered 8 sentences. The next ones come tomorrow.</p>${button("Back to Today", "today", "main push")}</div>`;
    const [text, options, right, why] = cards[state.card], done = state.answer !== null;
    return `<div class="screen"><div class="row"><progress class="grow" max="8" value="${state.card + (done ? 1 : 0)}"></progress>${state.card + 1} of 8</div><div class="card"><div class="row">${button("▷", `say:${text.replace("___", options[right])}`, "main", 'aria-label="Play the sentence"')}<h2>${text}</h2></div></div><b>Which word did you hear?</b>
      ${options.map((o, i) => `<button ${done ? "disabled" : ""} data-go="answer:${i}" class="${done && i === right ? "right" : done && i === state.answer ? "wrong" : ""}">${o}${done && i === right ? " ✓" : done && i === state.answer ? " ✕" : ""}</button>`).join("")}
      ${done ? `<p><b>${state.answer === right ? "Right." : `It was ${options[right]}.`}</b> ${why}</p>${button("Next", "next", "main push")}` : ""}</div>`; },
  words: () => `<div class="screen"><h1>Words</h1>${state.saved.length ? state.saved.map((w) => `<div class="card"><h2>${w.toLowerCase()}</h2><p class="quiet">${(help[w] ?? help[`${w}?`])[1]}</p></div>`).join("") : `<div class="card"><h2>kaheksalt</h2><p class="quiet">Example. Tap any word while you listen to save it here.</p></div>`}</div>${tabs("Words")}`,
  me: () => `<div class="screen"><h1>Me</h1><div class="card"><b>Level</b><p>${state.level}</p>${button("Change level", "level")}</div><div class="card"><b>Language</b><p>${state.language}</p>${button("Change language", "language")}</div><div class="card"><b>Private mode is on</b><p>Captions stay on this phone.</p></div></div>${tabs("Me")}`,
};

const actions = {
  "set-language": (v) => { state.language = v; }, "set-level": (v) => { state.level = v; }, pause: () => { state.paused = !state.paused; },
  size: () => { state.size = { 24: 30, 30: 36, 36: 44, 44: 24 }[state.size]; }, word: (v) => { state.word = v; state.screen = "word"; }, save: (v) => { state.saved.push(v); },
  say: (v) => say(v), play: (v) => say(prepare[v][0], 0.8), "play-all": () => say(prepare.map((p) => p[0]).join(" "), 0.8),
  speak: () => { state.detail = true; state.confirmed = false; say("Voinko siirtää ajan torstaille kello 15?"); }, reply: () => {}, confirm: () => { state.confirmed = true; },
  answer: (v) => { state.answer = Number(v); }, next: () => { state.card++; state.answer = null; }, review: () => { state.screen = "review"; state.card = 0; state.answer = null; },
};
function render() { phone.innerHTML = screens[state.screen](); }
function go(target) {
  const at = target.indexOf(":"), name = at < 0 ? target : target.slice(0, at);
  log.push({ seconds: Math.round((performance.now() - started) / 100) / 10, from: state.screen, tap: target });
  if (actions[name]) actions[name](target.slice(at + 1)); else state.screen = name;
  render();
}
phone.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
function saveLog() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([["seconds,from,tap", ...log.map((l) => `${l.seconds},${l.from},"${l.tap}"`)].join("\n")], { type: "text/csv" }));
  a.download = "taps.csv"; a.click();
}
addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") { state = fresh(); log = []; started = performance.now(); render(); }
  if (e.key === "l" || e.key === "L") saveLog();
});
// The conversation moves on by itself while Listen is open.
setInterval(() => { if (state.screen === "listen" && !state.paused) { state.said = (state.said + 1) % conversation.length; render(); } }, 7000);
render();
// For the automatic walk through the six tasks.
window.prototype = { go, state: () => state, screens: Object.keys(screens), log: () => log };
