# Speech and language experiments

Everything here runs on real dialect speech: [Samples of Spoken Finnish](http://urn.fi/urn:nbn:fi:lb-2023012601),
© Institute for the Languages of Finland, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
50 places, 840,000 words in spoken and standard form, with sound. The corpus is
downloaded when needed and is not in this repo.

Ten places (05, 10, … 50) are only for testing, five (03, 13, … 43) for choosing
settings, 35 for training. The split was fixed before the first result.

| File | Does |
| --- | --- |
| `corpus.py` | Reads the corpus; fetches 60 minutes of test audio, 36 of them scored |
| `models.py`, `export_recogniser.py` | Download the recognisers; make the int8 file for the phone |
| `transcribe.py`, `speed.py`, `report_recognisers.py` | Compare the recognisers |
| `train_normaliser.py`, `report_normaliser.py` | Train and score the normaliser |
| `kaista.py` | Replays the phone and server switch over three networks |

The heavy work runs on GitHub's free runners: **Actions → Speech experiments → Run
workflow**. To run it yourself, install `requirements.txt` and follow the steps in
`.github/workflows/speech.yml`. Expect 3 GB of downloads and use 16 GB of memory.
