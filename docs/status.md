# Status, weeks 1 to 3

| Week | Work | State |
| --- | --- | --- |
| 1 to 2 | Interview 10 newcomers | **To do.** [Kit ready](../research/interviews/README.md), 0 of 10 done |
| 1 to 2 | Collect 100 spoken sentences | **Drafted, not collected.** [0 of 100 checked by a Finnish speaker](../research/sentences/README.md) |
| 1 to 2 | Compare rules with an LLM | Done on the drafts. [Result](../research/normaliser/README.md). Repeat on real sentences |
| 3 | Flows | Done. [Flows](flows.md) |
| 3 | Sketches | Done. `design/sketches.html`, 15 screens to print |
| 3 | Visual system | First version done. `design/visual-system.html` |
| 3 | Test the sketches with 5 people | **To do.** [Script ready](../research/sketch-test/README.md), 0 of 5 done |

The clickable prototype belongs to week 4 and is not started.

## Pass marks

`npm run gates` reads the two result files and prints pass, fail, or not enough
people yet. Both are at "not enough people yet". The interview result decides
whether to keep this user group, so do it before building further.

## Next, in this order

1. Interview 10 people. Ask each one about the sketch test.
2. Ask a Finnish speaker to check the 100 sentences, and add sentences you hear.
3. Make the heard sentences the new test split, fix the known rule bugs, and run
   the comparison again.
4. Test the sketches with 5 people, then start the prototype.

## Commands

| Command | Does |
| --- | --- |
| `npm test`, `npm run typecheck` | Checks the code |
| `npm run compare` | Rebuilds the rules and LLM report |
| `npm run gates` | Shows the pass marks |
| `npm run tokens` | Rebuilds `design/tokens.css` after a change in `src/design/tokens.ts` |
