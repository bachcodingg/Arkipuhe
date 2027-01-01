# Which recogniser goes on the phone, weeks 5 to 7

**Aalto's small model, compressed to int8.** [Full numbers](report.md).

| Recogniser | Word error rate | Size |
| --- | --- | --- |
| Aalto base, int8 (chosen) | 32.1% | 122 MB |
| Aalto base | 31.9% | 378 MB |
| Aalto large | 29.8% | 1,262 MB |
| Parakeet v3, int8 | 43.2% | 672 MB |
| Whisper tiny, Finnish | 75.8% | 151 MB |

- Compressing costs 0.1 points. The plan allows 1.
- The large model makes 2.2 points fewer errors. It is too big for a phone.
- The chosen model needs 0.02 s of work per second of speech on a 4-core server.

## Pass mark: faster than real time on a phone

**Not measured on a phone yet.** The server result leaves a lot of room, but
only a real, cheap Android phone settles it. If it is slower than real time, the
plan is to use the phone's own recogniser.

## Read the numbers with care

- **This is not the speech the app will hear.** It is dialect, mostly from older
  people interviewed decades ago: 36 minutes of scored speech inside 60 minutes of
  sound, from 10 places. Nobody has recorded
  [the 60 minutes of everyday speech](../recordings/README.md) yet.
- A word counts as right if it matches the spoken or the standard form, or misses
  only its last consonant. The corpus writes sounds that no recogniser writes.
- The numbers cannot be compared with published results, which use other recordings.

## The dotted line

The app puts a dotted line under words the recogniser gives less than 0.8. That is
about 12% of words, and fewer than half of them are right. Above 0.9, 84% are right.

## Two mistakes worth remembering

- The large model needs its sound set to equal loudness, and the small one must not
  have it. With the wrong setting the large model looked worse than the small one.
- One compression setting gave a model that heard nothing at all on common
  processors, without any error. `reduce_range` in `ml/export_recogniser.py` prevents it.
  Score the file again after any change there.
