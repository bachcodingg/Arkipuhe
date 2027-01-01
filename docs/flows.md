# Flows, week 3

Four tabs: **Today, Listen, Words, Me**. Nothing is deeper than two taps.
Sheet numbers refer to [design/sketches.html](../design/sketches.html).

## Map

```mermaid
flowchart LR
  First["First use (1-3)"] --> Today["Today (4)"]
  Today --> Prepare["Prepare (7)"]
  Today --> Listen["Listen (5)"]
  Today --> Review["Review (9)"]
  Listen --> Word["Word help (6)"]
  Listen --> Talk["Talk (8)"]
  Words["Words (10)"] --> Word
  Me["Me (11)"] --> Level["Level, language, text size, private mode, backup"]
  Share["Share from WhatsApp or Telegram"] --> Listen
```

## The six tasks

These are also the tasks for the clickable prototype in week 4.

| # | Task | Steps | Target |
| --- | --- | --- | --- |
| 1 | Understand someone now | Today → **Listen now** | 1 tap, captions within 2 seconds |
| 2 | Learn a word from the talk | Listen → **word** → **Save to my words** | 2 taps |
| 3 | Get ready for an event | Today → **Prepare**, play the sentences | 1 tap, 3 minutes |
| 4 | Ask something back | Listen → **Talk** → **Speak** → **Right** on the detail card | 3 taps |
| 5 | Review | Today → **Start**, answer 8 cards | 4 minutes |
| 6 | First use | Language → level check or **Skip** → microphone | Under 1 minute if skipped |

## First use

```mermaid
flowchart TD
  A[Choose your language] --> B{5-minute level check?}
  B -- Start --> C[20 questions] --> D[Suggested level, can be changed]
  B -- Skip --> E[Choose a level, A2 is preselected]
  D --> F[Why the app needs the microphone]
  E --> F
  F --> G{Permission}
  G -- Allowed --> H[Today]
  G -- Denied --> H
```

Denying the microphone never blocks the app. Listen then shows the reason, a
button to settings, and a text box that still works.

## Listen

```mermaid
stateDiagram-v2
  [*] --> Permission: no permission
  [*] --> Waiting: permission given
  Permission --> Waiting: allowed in settings
  Permission --> Typing: types a sentence instead
  Waiting --> Captioning: Finnish heard
  Captioning --> Waiting: silence
  Captioning --> Noisy: hard to hear
  Noisy --> Captioning: clearer
  Captioning --> WordHelp: tap a word
  WordHelp --> Captioning: close
  Captioning --> Paused: Pause
  Paused --> Waiting: Continue
  Captioning --> Talk: tap Talk
  Talk --> Waiting: back
```

| State | The user sees |
| --- | --- |
| Permission | The reason, a button to settings, a text box |
| Waiting | "Listening for Finnish" and a flat sound line |
| Noisy | "Hard to hear. Move the phone closer." Captions continue |
| Two people at once | The louder voice, with dotted words |
| Language pack missing | Size, progress and "Use English for now" |
| Phone too slow | Captions by sentence instead of word by word |

Word help pauses nothing: captions keep arriving behind the sheet, and the newest
sentence is on screen when it closes.

## Questions the sketches must answer

- Is **Listen now** still found first when an event card sits above it?
- Do people read the orange word as "the standard form" or as "a mistake"?
- Does the dotted line say "not sure" without the help text?
