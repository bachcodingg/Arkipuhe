# How long until the first words, week 11

Pass mark: the first caption within 2 seconds in 9 of 10 cases. [Full numbers](report.md).

**Passes on a 4-core server: 99% within 2 seconds. Not measured on a phone.** A phone
three times slower than that server would miss the mark, with 82%. So
the speed of a real, cheap Android phone decides this, and it is the next thing to measure.

The timing plays 10 real recordings through the same code the app uses, one minute
from each. It starts when the code notices speech. It leaves out the time to draw the
words on the screen.

The loop makes more errors than the [recogniser test](../recognisers/README.md), 40%
against 32%. It has to find the sentences itself, and it is scored on more speech,
including sentences over 15 seconds that the other test leaves out.

Limits of 8 and 12 seconds for the longest sentence were compared. 12 gave fewer
errors and shorter waits.
