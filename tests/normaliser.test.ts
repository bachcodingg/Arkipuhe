import assert from "node:assert/strict";
import { test } from "node:test";
import { normalise, toStandard } from "../src/normaliser/index.ts";

const cases: [spoken: string, standard: string][] = [
  ["Tuuksä huomen kaheksalt?", "Tuletko sinä huomenna kahdeksalta?"],
  ["Mä oon kotona.", "Minä olen kotona."],
  ["Meeks sä kauppaan?", "Menetkö sinä kauppaan?"],
  ["Meeks tää kauppaan?", "Meneekö tämä kauppaan?"],
  ["Mun puhelin on rikki.", "Minun puhelimeni on rikki."],
  ["Mun pitää lähtee.", "Minun pitää lähtee."],
  ["Me mennään kotiin.", "Me menemme kotiin."],
  ["Mennään kotiin.", "Mennään kotiin."],
  ["Se maksaa viiskyt.", "Se maksaa viisikymmentä."],
  ["Oisko kahella aikaa?", "Olisiko kahdella aikaa?"],
  ["Tuu illal yheksält.", "Tule illalla yhdeksältä."],
  ["Selkä tuli kipeeks.", "Selkä tuli kipeäksi."],
  ["Ilman korttia sä et pääse.", "Ilman korttia sinä et pääse."],
  ["Mä luulin, et sä tuut.", "Minä luulin, että sinä tulet."],
  ["Voiks mä tulla?", "Voinko minä tulla?"],
  ["Sano se uudestaan.", "Sano se uudestaan."],
  ["Jää pois täällä.", "Jää pois täällä."],
  ["Ootsä just muuttanu?", "Oletko sinä juuri muuttanut?"],
  ["Kauanks sä oot asunu täällä?", "Kauanko sinä olet asunut täällä?"],
  ["Maksatteks te yhessä?", "Maksatteko te yhdessä?"],
  ["Ootteks te valmiita?", "Oletteko te valmiita?"],
  ["Mitä jos kysyttäis?", "Mitä jos kysyttäisiin?"],
];
for (const [spoken, standard] of cases) test(`${spoken} → ${standard}`, () => assert.equal(toStandard(spoken), standard));

test("leaves correct standard Finnish alone", () => {
  const words = ("metsä vatsa hevonen eräs kaunis valmis tennis sävel kyynel askel menu tyyny vaunu keinu hullu hylly mylly " +
    "kannu pannu messu possu laatikko aurinko viikko mansikka toinen iloinen nainen opas vieras sairas vastaus kysymys kirjasto " +
    "maksa kahvi lounas kiireinen asiakas kymmenes tietokone puhelin lääkäri syksy suksi kauppias neuvola yhteensä kahden " +
    "yhden yhä kahina lasku kuitti ennen ilmainen osoite").split(" ");
  assert.deepEqual(words.filter((w) => toStandard(w) !== w), []);
});

test("keeps names, punctuation and empty input", () => {
  assert.equal(toStandard("Moi, oon Matti Mäkinen!"), "Moi, olen Matti Mäkinen!");
  assert.deepEqual(normalise("  "), []);
});

test("marks only changed words, and flags guesses", () => {
  const pairs = normalise("Mut mä asun täällä.");
  assert.deepEqual(pairs.map((p) => p.changed), [true, true, false, false]);
  assert.deepEqual(pairs.map((p) => p.unsure), [true, false, false, false]);
});

test("names the rules that fired, for the explanations", () => {
  assert.deepEqual(normalise("kaheksalt")[0]!.rules, ["lost-final-a", "lost-d-number"]);
});
