/** Whole-word forms. `?` at the end marks a guess that depends on context. */
const table = `
just juuri | kannattais kannattaisi | aikasemmin aikaisemmin | viistoista viisitoista
# pronouns
mä minä | sä sinä | mun minun | sun sinun | mut mutta? | mua minua | sua sinua
mulla minulla | sulla sinulla | mulle minulle | sulle sinulle | multa minulta | sulta sinulta
mussa minussa | sussa sinussa | musta minusta? | susta sinusta | meiän meidän | teiän teidän | heiän heidän
# demonstratives and places
tää tämä | toi tuo? | noi nuo | nää nämä | tän tämän | ton tuon | tota tuota | tossa tuossa | tosta tuosta
tohon tuohon | tolla tuolla | tolle tuolle | tonne tuonne | tuol tuolla | tääl täällä | siel siellä
täs tässä | tos tuossa | siin siinä | tost tuosta | täst tästä | siit siitä
# olla
oon olen | oot olet | oo ole | ootte olette | oisin olisin | oisit olisit | ois olisi | oltas oltaisiin | ollu ollut
# common verbs
tuun tulen | tuut tulet | tuu tule | tuutte tulette | meen menen | meet menet | mee mene | meette menette
paan panen | paat panet | paa pane | nään näen | näät näet | tiiän tiedän | tiiät tiedät | tiiä tiedä | tietty tietysti?
tarviin tarvitsen | tarviit tarvitset | tarvii tarvitsee | tarttee tarvitsee | haluun haluan | haluut haluat
lähen lähden | lähet lähdet | lähe lähde | kato katso | oota odota | oottaa odottaa | kattoo katsoo
tehä tehdä | nähä nähdä | sano sanoi? | viitti viitsi
# infinitives that look like the third person
istuu istua? | kysyy kysyä? | puhuu puhua?
# small words
sit sitten | sitte sitten | et että? | ku kun? | ni niin | niinku niin_kuin | vaa vain | vaan vain?
viel vielä | huomen huomenna | kans kanssa | takas takaisin | ens ensi | viimestään viimeistään
millon milloin | sillon silloin | puol puoli | kiitti kiitos | anteeks anteeksi | kotosin kotoisin
miks miksi | siks siksi | semmonen sellainen | semmoset sellaiset | kämppään asuntoon | kämppä asunto | kämpässä asunnossa
# numbers
yks yksi | kaks kaksi | viis viisi | kuus kuusi | uus uusi | seittemän seitsemän | seittemältä seitsemältä
# partitives with a long vowel
suomee suomea | euroo euroa | vuoroo vuoroa | maitoo maitoa | järkee järkeä | kahvii kahvia
`;

export interface Entry { standard: string; unsure: boolean }

export const words = new Map<string, Entry>();
for (const line of table.split("\n")) {
  if (!line.trim() || line.startsWith("#")) continue;
  for (const pair of line.split("|")) {
    const [spoken, standard] = pair.trim().split(" ");
    if (!spoken || !standard) throw new Error(`Bad lexicon entry: ${pair}`);
    words.set(spoken, { standard: standard.replace("?", "").replace("_", " "), unsure: standard.endsWith("?") });
  }
}

/** Spoken verb stem before -ksä / -tsä → standard second person singular. */
export const secondPerson = new Map(Object.entries({
  oo: "olet", oot: "olet", tuu: "tulet", tuut: "tulet", mee: "menet", meet: "menet", tii: "tiedät", tiiä: "tiedät",
  tiiät: "tiedät", nää: "näet", näät: "näet", paa: "panet", lähe: "lähdet", tarvii: "tarvitset",
}));

/** Passive used with "me" → the -mme form. */
export const wePassive = new Map(Object.entries({
  ollaan: "olemme", mennään: "menemme", tullaan: "tulemme", nähään: "näemme", nähdään: "näemme",
  tehään: "teemme", tehdään: "teemme", voidaan: "voimme", voiaan: "voimme", otetaan: "otamme",
  lähetään: "lähdemme", lähdetään: "lähdemme", syödään: "syömme", syyään: "syömme", käydään: "käymme",
  käyään: "käymme", halutaan: "haluamme", tiedetään: "tiedämme", voitais: "voisimme", voitaisiin: "voisimme",
  oltiin: "olimme", mentiin: "menimme", tultiin: "tulimme", saadaan: "saamme", puhutaan: "puhumme",
}));

/** Nouns that take a possessive suffix after mun / sun / meiän. First and second person singular share the stem. */
export const possessed = new Map(Object.entries({
  auto: "auto", kaveri: "kaveri", koti: "koti", nimi: "nime", vuoro: "vuoro", selkä: "selkä", puhelin: "puhelime",
  hissi: "hissi", lapsi: "lapse", vaimo: "vaimo", mies: "miehe", äiti: "äiti", isä: "isä", työ: "työ", pomo: "pomo",
  mielestä: "mielestä", avain: "avaime", osoite: "osoittee", kanssa: "kanssa",
}));

/** Real standard words that the ending rules would otherwise damage. */
export const keep = new Set([
  "pois", "kaunis", "valmis", "kallis", "siis", "ruis", "roskis", "kiltis", "tiivis", "raitis", "altis", "aulis", "kalkkis",
  "tennis", "askel", "sammal", "kannel", "nivel", "taival", "kyynel", "sävel", "ommel",
  "tyyny", "vaunu", "keinu", "hullu", "hylly", "mylly", "kannu", "pannu", "messu", "possu", "metsä", "hevonen",
]);
