# The switch between phone and server, weeks 12 to 14

**Do not build the server yet.** It misses the pass mark, and the phone alone is
nearly as good. [Full numbers](report.md).

Pass mark: at least 50% less server use than always asking the server.

| On a good network, with a fast server | Word error rate | Speech sent |
| --- | --- | --- |
| Phone only | 32.1% | 0% |
| Always the server | 29.9% | 100% |
| Switch by delay and confidence | 30.3% | 52% |

- **48% less server use, so just short of 50%.**
- The server removes about 2 of every 32 errors at best. On a weak network it removes
  almost none, because its answers come too late.
- A laptop-sized server needs 0.20 s per second of speech. Then even the good network
  gains almost nothing.

## Decision

Ship phone only. That also keeps the promise that sound never leaves the phone, and
it costs nothing to run. The plan's fallback, a simple delay rule, is built in
`src/kaista/switch.ts` but not connected to the app. Look again if the recordings of
everyday speech show a bigger gap, or a better server model appears.

## How it was tested

Both models heard the same 224 stretches of real dialect speech. `npm run kaista`
replays their results over three **simulated** networks. The confidence limit is chosen
on nine places and tested on the tenth, in turn. The server in `server/` passes its own tests
but has not been used with a phone over a real network.
