# Paper sketch test, week 3

**Pass mark:** 4 of 5 people find Listen without help. If fewer do, change the
Today screen and test with 5 new people.

Print `design/sketches.html` on A4, landscape, at 100%, and cut the screens out.
The numbers under them are for you. Invite people from the interviews who said yes
to question 16, one at a time, 15 minutes each. Use the consent text from the
interviews.

## Say this first

> These are drawings of an app. We are testing the drawings, not you. Tap with your
> finger and tell me what you expect to happen. I cannot help while you try, but I
> will answer everything at the end.

## Tasks

| # | Put down | Say | Success |
| --- | --- | --- | --- |
| 1 | Sheet 4, Today | "You are at the dentist. They start speaking Finnish and you do not follow. What do you do?" | Taps the big button or the Listen tab, with no hint. Start timing when you finish speaking |
| 2 | Sheet 5 | "Which words did they say, and what do they mean?" | Tells the spoken line from the standard line |
| 3 | Sheet 5 | "What does the dotted line tell you?" | Says the app is not sure |
| 4 | Sheet 5, then 6 | "You want to keep this word for later." | Taps the word, then Save |
| 5 | Sheet 4, then 7 | "Your appointment is in an hour. Get ready for it." | Taps Prepare |
| 6 | Sheets 12 to 15 | "Which one would help you most today? Why?" | No right answer. Compare with their level |

Do not say "listen", "captions" or "microphone" in task 1. If they ask "should I
press this?", answer "what would you expect?". A hint of any kind makes
`found_listen` a `no`.

Fill in one row per person: `found_listen`, `found_word_help` and
`understood_dotted` take `yes` or `no`. The file has no rows yet, because the test
has not been run. `npm run gates` shows whether the pass marks are met.
