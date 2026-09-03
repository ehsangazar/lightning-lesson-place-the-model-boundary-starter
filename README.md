# Place the model boundary

Takeaway repo for the Lightning Lesson **AI Architecture: Place the Model
Boundary**. Three commands, no API key, no network, no runtime dependencies.

```sh
npm install
npm run boundary   # draw the line, and check the line you drew
npm run compare    # the same 24 emails through two boundary placements
npm run contain    # validation, fallback and blast radius, and what still gets through
npm test           # 26 tests, including the numbers the slides claim
```

Node 22.6 or newer. TypeScript runs natively via `--experimental-strip-types`,
so there is no build step and nothing to compile.

## The system

A refund desk. A customer emails something annoyed and imprecise, an order
record already exists in the ledger, and something has to decide whether money
moves and how much. Every command in this repo runs against the same 24 emails
in `fixtures/cases.ts`.

Two placements of the same boundary, both of them real:

**Boundary A, the model decides.** One prompt, the whole job, JSON out,
validated against a schema. Five fields cross the seam: `decision`,
`refundPence`, `explanation`, `notifyCustomer`, `confidence`. This is not a
strawman. It is fewer files, fewer tests and less code than the alternative, and
on the happy path you cannot tell them apart.

**Boundary B, the model reads and the code decides.** Two fields cross the seam:
a `reasonCode` chosen from six values we wrote, and `evidence`, spans copied
verbatim out of the email. The money is computed by `src/policy.ts`. Nobody asks
the model for a number.

## What each command is for

**`npm run boundary`** reads `pipelines/shipped.ts`, which declares the eight
steps of the desk as data, and applies three tests to each one:

| Test | Question | If yes |
|---|---|---|
| Repeat | must the same input give the same answer twice? | it is code |
| Authority | does the step make a fact true by saying it? | it is code |
| Recovery | if it is wrong for a week, can you undo it cheaply? | if not, it is code |

It prints `PASS` on the shipped pipeline, because a checker that only ever
prints red is not a checker. `npm run boundary -- drifted` moves one step across
the line and exits 1, which is the shape of the CI gate.

**`npm run compare`** is the one to run if you only run one. It puts all 24
emails through both placements and prints a tally. The row that matters is not
"wrong":

```
                                     boundary A   boundary B
  schema-valid                          24 / 24      24 / 24
  model fields crossing the seam            120           48
  of those, checkable by the code             0           41
  stopped at the seam                         0            3
```

Boundary A is schema-valid on every case and its receiving code can check none
of it. There is no bug there to fix: a free number has nothing to be compared
against. Below that line the output prints what the answer key says, and then
tells you that your production system does not have one.

**`npm run contain`** is the third of the three layers people usually mean by
"handle it when the model is wrong": validate at the seam against the record
rather than the schema, degrade toward the reversible outcome rather than the
cheap one, and cap what a single decision and an hour of decisions can move. It
finishes on the failure that gets through all three, which is the part worth
reading twice.

**`npm run record`** replaces the recordings with real model output. It is the
only command that costs money and the only one that needs a key.

## The honest caveat

**The recordings in `fixtures/recordings/` are synthetic.** They were written by
hand to a declared error profile in `fixtures/synthesize.ts`, not sampled from a
model, so that the demo is identical every time and the five wrong answers are
five *different* policy slips rather than five of the same one. The `GBP 208.50`
this repo prints is a property of that fixture set. It is not a measurement of
any model, and it is not a claim about how often models get arithmetic wrong.

To stop taking my word for it:

```sh
LLM_MODE=live OPENAI_API_KEY=sk-... npm run record
npm run compare
```

The counts will move.

**The row that will not move is `checkable by the code`.** Zero of five against
forty-one of forty-eight is a property of the two schemas, not of anybody's
model. That is the actual claim of the lesson, and it is true before a single
token is generated.

**Two other things this repo is deliberately honest about.** Seven of the
twenty-four readings land on `CHANGED_MIND` or `NOT_ELIGIBLE`, which nothing in
the order record can dispute, so boundary B has an unfalsifiable set too and
`npm run contain` prints it rather than hiding it. And `src/boundaryStrict.ts`
deletes the model entirely; it refuses 7 of the 24 emails and is confidently
wrong on 2 more, which is what over-correcting looks like.

## Layout

```
common/llm.ts           the ONE vendor seam. replay by default, OpenAI over fetch when live
src/tests.ts            the three tests, six lines
src/policy.ts           the refund policy. deterministic, tested, no model anywhere near it
src/seam.ts             what is allowed through, and which fields can be argued with
src/boundaryA.ts        the model decides
src/boundaryB.ts        the model reads, the code decides
src/boundaryStrict.ts   no model at all, for the over-corrected case
pipelines/shipped.ts    the eight steps declared as data. the thing to copy into your repo
fixtures/cases.ts       24 emails, 24 order records, and an answer key that is a fiction
fixtures/synthesize.ts  how the recordings were made, and the error profile they encode
runbook.md              the run sheet for the live lesson, every command written out
```

## Licence

MIT. Take it into work.
