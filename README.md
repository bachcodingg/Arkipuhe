# Arkipuhe

Arkipuhe helps people in Finland understand spoken Finnish today and pass a
Finnish test later. Textbooks teach *Tuletko sinä huomenna kahdeksalta?* People
say *Tuuksä huomen kaheksalt?* The app shows both, with a translation.

| Line | Text |
| --- | --- |
| As said | Tuuksä huomen kaheksalt? |
| Standard Finnish | Tuletko sinä huomenna kahdeksalta? |
| Your language | Are you coming tomorrow at eight? |

The code is at week 13 of the plan: an early Android app that runs on the phone
alone. No user research has been done yet. See [docs/status.md](docs/status.md)
for results and open work.

| Folder | Holds |
| --- | --- |
| `app` | The Android app. [How to install it](app/README.md) |
| `src` | The logic the app shares with the tests |
| `prototype`, `design` | Clickable prototype, sketches, visual system |
| `research` | Test kits for people, and the results of every experiment |
| `ml`, `server` | Speech experiments, and a test server that the app does not use |

## Setup

Needs Node 24 or newer, which runs the TypeScript files directly.

```sh
npm install
npm test
npm run typecheck
```

## Sources

Trained and tested on [Samples of Spoken Finnish](http://urn.fi/urn:nbn:fi:lb-2023012601),
© Institute for the Languages of Finland, CC BY 4.0. Recogniser by Aalto University,
[wav2vec2-base](https://huggingface.co/GetmanY1/wav2vec2-base-fi-lp-cont-pt-1500h), Apache 2.0.
