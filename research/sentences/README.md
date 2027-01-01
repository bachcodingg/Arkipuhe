# 100 spoken sentences, weeks 1 to 2

`sentences.tsv` pairs spoken Finnish with standard Finnish and English, 25
sentences for each level.

> **These sentences are drafts.** An AI assistant wrote them. Nobody was recorded
> and no Finnish speaker has checked them yet, so `source` is `drafted` and
> `checked_by` is empty on every row. Until that changes, a score on this file
> shows that the tools work. It does not show how the app will do on real speech.

## Turning drafts into collected data

1. Ask a Finnish speaker two things per row: would anyone say this, and is the
   standard form right? Fix the row and put their initials in `checked_by`.
2. Replace drafts with sentences you really hear. Write them down from memory right
   after, without names or private details, and set `source` to `heard`. Do not
   record people secretly.
3. Sentences from a published corpus get `source` = the corpus name. Check that its
   licence allows redistribution, because this repo is public.
4. Aim for at least 50 `heard` rows, from several speakers and regions.

`npm run eval` prints how many rows are checked and heard.

## Columns

| Column | Meaning |
| --- | --- |
| `level` | The level whose topics the sentence belongs to. Not a measured difficulty |
| `split` | `dev` (60) for writing rules, `test` (40) for scoring only |
| `source` | `drafted`, `heard`, or a corpus name |
| `checked_by` | Initials of the Finnish speaker who approved the row |

Do not write a rule because of a `test` row. That makes the score meaningless.

## How to write the standard form

| Case | Rule | Example |
| --- | --- | --- |
| Word order | Keep it | |
| Pronouns | Keep the ones that were said, add none | mä oon → minä olen |
| *se*, *ne* for people | Keep. Changing them to *hän*, *he* is a guess about who is meant | |
| *me* + passive | Use the *-mme* form | me mennään → me menemme |
| Passive without *me* | Keep the passive | mietitään → mietitään |
| Plural subject, singular verb | Use the plural verb | ne soittaa → ne soittavat |
| Possessor | Add the suffix | mun vuoro → minun vuoroni |
| Slang | Use the neutral word | kämppä → asunto |
| Greetings and fillers | Keep | moi, joo |
| Already standard | Leave alone. These rows catch over-correction | |
