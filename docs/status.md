# Status after week 13

The code is at week 13. **The research with people is still at week 1**: nobody has been
interviewed, recorded or observed yet, and only people can do that.

## Needs people

| Plan week | Work | Done |
| --- | --- | --- |
| 1 to 2 | [Interview 10 newcomers](../research/interviews/README.md) | 0 of 10 |
| 1 to 2 | [Check 100 sentences with a Finnish speaker](../research/sentences/README.md) | 0 of 100 |
| 3 | [Sketch test](../research/sketch-test/README.md) | 0 of 5 |
| 4 | [Prototype test](../research/prototype-test/README.md) | 0 of 5 |
| 5 to 7 | [Record everyday Finnish with consent](../research/recordings/README.md) | 0 of 60 minutes |
| 7 | Time the app on a cheap Android phone | Not done |
| 11 | [Café test](../research/cafe-test/README.md) | 0 of 5 |
| 9 | Vietnamese, Russian and Finnish texts read by native speakers | Not done, all are drafts |

`npm run gates` shows the pass marks. All say "not enough people yet".

## Built

| Week | Work | Result |
| --- | --- | --- |
| 1 to 3 | Kits, rules, flows, sketches, visual system | Done |
| 4 | Clickable prototype, `prototype/index.html` | Done |
| 5 to 7 | [Recognisers compared](../research/recognisers/README.md) | Aalto's small model, 32% of words wrong on old dialect recordings |
| 8 to 11 | [Android app](../app/README.md): first use, Listen, word help, A2, three languages | Works on an emulator with recorded speech. Never run on a real phone or with a live microphone |
| 11 | [Wait for the first caption](../research/captions/README.md) | 99% within 2 s on a server. Phone unknown |
| 12 | [Trained normaliser](../research/normaliser/README.md) | **Passes**: 23% of words wrong, the rules 50% |
| 13 | [Kaista switch](../research/kaista/README.md) | **Misses**: 48% less server use, needs 50%. Ship phone only |

Week 14 finishes the normaliser and switch work. Both already have a result.

**Translation is weak on dialect.** On the test recording, some translated sentences make no
sense. Mistakes from the recogniser add to those of Google's on-phone translator. Nobody has
measured this yet; the café test will show whether people still get the meaning.

## Decisions for you

1. **Interview before building more.** The plan says the interviews decide whether to keep
   this user group.
2. **Keep the trained model on for everyday speech?** It wins clearly on dialect but does
   worse than the rules on the 40 drafted town sentences. Real recordings decide.
3. **Apply for the Donate Speech corpus?** It is modern everyday speech and would fix the
   biggest gap in these results, but it needs a licence agreement in your name.

## Next, in this order

1. Install the app on a cheap Android phone and time the first caption.
2. Interview 10 people. Show each one the prototype.
3. Record the first 10 minutes of everyday speech, and score both models on it.
4. Ask a Finnish speaker to check the 100 sentences.

## Commands

| Command | Does |
| --- | --- |
| `npm test`, `npm run typecheck` | Checks the code |
| `npm run gates` | Shows the pass marks |
| `npm run compare` | Rebuilds the rules and LLM report |
| `npm run kaista` | Rebuilds the switch report |
| `npm run tokens` | Rebuilds `design/tokens.css` after a change in `src/design/tokens.ts` |

The speech experiments and the APK are built on GitHub, under **Actions**.
