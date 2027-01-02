# From spoken to standard Finnish

- [Weeks 12 to 14: a small trained model](#the-trained-model-weeks-12-to-14)
- [Week 2: rules compared with an LLM](#rules-compared-with-an-llm-week-2)

# The trained model, weeks 12 to 14

**It passes: it beats the rules on speakers it never heard.** [Full numbers](trained.md).

| Words wrong | Rules | Model | Both, as in the app |
| --- | --- | --- | --- |
| Real dialect speech, 10 unseen places | 49.8% | 17.4% | 22.9% |

| Sentences fully right | Rules | Model | Both, as in the app |
| --- | --- | --- | --- |
| 40 drafted everyday sentences | 32 | 9 | 24 |

**The second table is a warning.** The model learned from old countryside dialect, and
on modern town speech it still "corrects" some words that were right. Those 40
sentences are drafts nobody has checked, so they cannot settle it. Real recordings can.
If the rules alone win there too, set `SURE.standard` in `src/listen/pairs.ts` to 1.1,
which turns the model off.

## How the two work together

The rules go first, because the app can explain a rule. The model changes a word only
when no sure rule did and it is at least 0.7 confident. That limit was chosen on the
60 drafted dev sentences and on five places kept apart for choosing settings. The
rules were written for those 60 sentences, so they flatter it.

The model reads letters and decides what each one becomes. It has 1.3 million
weights, is 1.3 MB, and was trained in 25 minutes on a free GitHub machine.

# Rules compared with an LLM, week 2

`npm run compare` rebuilds [report.md](report.md) from the dataset, the rules in
`src/normaliser`, and the saved answers in `claude-haiku-5-5.tsv`. It needs no
network.

## Result

On 40 sentences the rules were not written for, the rules get 7.2% of words wrong
and the LLM 1.5%. Changing nothing gives 44.1%.

## What it means for the plan

- **Keep both, as planned.** Rules run on the phone, offline and at once. The LLM
  is better where the whole clause must change: *ei me olla päätetty* → *emme me ole
  päättäneet*, *ne päätti* → *ne päättivät*.
- **Those clause changes are the job of the trained normaliser** in weeks 12 to 14.
  More word rules will not fix them.

## Why not to trust the numbers yet

- The sentences are drafts that nobody has checked.
- An AI from the same family as the tested LLM wrote the sentences and the reference
  answers. That favours the LLM, and the rules were written by it too.
- Real captions come from a speech recogniser and contain its mistakes. These do not.
- The LLM ran once, on all 100 sentences in one request. A second run may differ.

## Known bugs in the rules

Scoring the test split showed these. They are left in on purpose: fixing them now
and quoting the same 40 sentences again would be marking our own homework. Fix them
when fresh `heard` sentences can serve as the new test split.

In week 14 the rules were fixed from the new Prepare and practice sentences. One of those
fixes, *kipeeks* → *kipeäksi*, also repaired the test sentence with *perjantaiks*. So the
rules now get 6.7% of words wrong instead of 7.2%, and that small gain is not a clean result.

| Said | Rules give | Should be |
| --- | --- | --- |
| sul | sul | sinulla |
| mennäänks me | menemmeko me | menemmekö me |

## Running the LLM again

Send [prompt.md](prompt.md) followed by lines of `id<TAB>spoken` and save the reply
as `<model>.tsv`. Never include the `standard` column. The stored file came from:

```sh
claude -p --model claude-haiku-5-5 --tools ""
```
