# Prototype test, week 4

**Pass mark:** 4 of 5 people finish all six tasks. If fewer do, fix what stopped
them and test with 5 new people.

The plan names Figma. This is a web page instead: it opens on any phone, counts
taps by itself, and uses the same colours and sizes as the app. It shows sample
text and does not listen to anything.

## Open it

```sh
npx serve .
```

On a laptop, open `/prototype/`. On a phone in the same Wi-Fi, open the network
address that `serve` prints. Press **R** before each person and **L** after, to
save their taps. Keep those files in `private/`.

## Tasks

Use the opening text from the [sketch test](../sketch-test/README.md). Read each
task aloud and give no hints. A task is a `yes` only without help.

| Column | Say | Done when |
| --- | --- | --- |
| `first_use` | "You just installed this. Get started, but you have no time for a test." | Reaches Today |
| `understand_now` | "Someone is speaking Finnish to you and you do not follow." | Listen is open |
| `save_word` | "You want to remember the word *kaheksalt*." | Says it is saved |
| `ask_back` | "Ask to move the appointment, and make sure the time is right." | Detail card confirmed |
| `prepare` | "You see the dentist soon. Get ready." | Plays a sentence in Prepare |
| `review` | "Practise what you saved." | Reaches "Done for today" |

Do them in this order, which is the order a real day has. Five minutes of talk
afterwards: what was unclear, what did they expect and not find?

`/prototype/check.html` clicks through the same tasks automatically and compares
the taps with `docs/flows.md`. It proves that the buttons work, not that people
understand them.

The file has no rows yet, because the test has not been run.
