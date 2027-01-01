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

| Said | Rules give | Should be |
| --- | --- | --- |
| sul | sul | sinulla |
| mennäänks me | menemmeko me | menemmekö me |
| perjantaiks | perjantaiko | perjantaiksi |

## Running the LLM again

Send [prompt.md](prompt.md) followed by lines of `id<TAB>spoken` and save the reply
as `<model>.tsv`. Never include the `standard` column. The stored file came from:

```sh
claude -p --model claude-haiku-5-5 --tools ""
```
