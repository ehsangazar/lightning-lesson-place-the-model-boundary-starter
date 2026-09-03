# runbook

The run sheet for **AI Architecture: Place the Model Boundary**, and a working
guide for anyone who wants to do the same exercise on their own pipeline.

Every command runs offline. There is no key, no account and no network call
unless you deliberately run `npm run record`.

| Tag | Means |
|---|---|
| `[ACTION]` | Something you do: a command to paste, a file to open, a slide to move to |
| `[SAY]` | The talk track. Phrasing to use verbatim, not a summary to improvise from |
| `[EXPECT]` | Exactly what the screen should show. Check it before you speak |
| `[IF IT FAILS]` | Decided in advance, so you are never debugging on air |

---

## The one thing this talk says

> **The boundary is not between what a model is good at and what code is good
> at. It is between what you can check and what you have to trust.**

And the rule that carries out of the room:

> **Out of the model, only ever a choice from a set you wrote.**

Three beats. Everything on stage is one of them.

**1 · The line got drawn by accident.** Nobody sat down and decided where the
model stops. Somebody wrote a prompt, and the boundary is wherever the prompt
happened to stop. Three tests fix that in about fifteen minutes.

**2 · The wrong line is invisible.** A model that decides is schema-valid, fluent
and confident on every case, and the code that receives its answer has nothing
to check it against. You do not find out. There is no alert for this.

**3 · Containment is three layers and none of them is enough.** Validate against
the record rather than the schema, degrade toward the outcome you can undo, and
cap the blast radius. Then name the set that gets through all three, because it
is not empty and pretending otherwise is how people get hurt.

---

## In plain English: the words this talk uses

| Term | What it actually means |
|---|---|
| **The boundary** | The line in your system where a model call starts and stops. It exists whether or not anybody drew it |
| **The seam** | The single place the model's output arrives in your code. If there is more than one, you do not have a boundary, you have a leak |
| **Deterministic** | Same input, same answer, every time. Ordinary code |
| **Assertion** | A claim that becomes true because something said it. "The customer is owed GBP 40" is an assertion. "The customer says it arrived late" is a reading |
| **Closed set** | A list of allowed values that you wrote down. Six reason codes, not "a string" |
| **Cross-check** | Testing the model's claim against a fact you already hold, rather than against a schema |
| **Verbatim citation** | The model quotes the input exactly, so a substring test can prove it did not invent the quote |
| **Blast radius** | The most damage one bad answer can do before something stops it |

---

## Pre-flight checklist

Ten minutes, before anyone is watching.

**Machine**

- [ ] `node --version` prints **v22.6 or newer**
- [ ] `npm install` completes
- [ ] `npm test` prints **26 passed**
- [ ] `npm run typecheck` prints nothing
- [ ] `cp .env.example .env` (kills the `.env not found` line above every command)
- [ ] `export NODE_NO_WARNINGS=1` (kills the type-stripping warning)
- [ ] `git status` is clean, so `git checkout pipelines/` undoes the live edit

**Room**

- [ ] Terminal font raised to projector size, checked from the back
- [ ] Deck open at **hub.gazar.dev/place-the-model-boundary/**, `F` for fullscreen
- [ ] `E` opens the speaker drawer. Confirm before you need it
- [ ] Repo link pasted into chat, ready to send **during the open, not at the end**
- [ ] `fixtures/cases.ts` open in a second window, scrolled to `c02`

**Rehearsal, once, out loud, with a timer**

- [ ] Beats 2 and 3 end to end. Those are the two the talk cannot lose.

---

## Beat 0 · Open (0 to 4 min)

`[ACTION]` Slide 1. Do not read the slide.

`[SAY]` "Everyone here has something in production with a model in it. Here is
my question. Who decided where the model stops?"

`[ACTION]` Wait two full seconds.

`[SAY]` "Not who decided to use a model. Who decided which steps it does. In
almost every system I have looked at, including two of mine, nobody decided.
Somebody wrote a prompt, and the boundary is wherever the prompt happened to
stop."

`[SAY]` "Thirty minutes. Three tests that tell you where the line should be,
then I am going to run the same twenty four customer emails through two
different placements of it, live, and the interesting column is not the one you
expect."

`[ACTION]` **Paste the repo link in chat now.**

---

## Beat 1 · The three tests (4 to 13 min)

`[ACTION]` Slide 5, the reframe. Say the spine.

`[SAY]` "The boundary is not between what a model is good at and what code is
good at. It is between **what you can check and what you have to trust.**"

`[ACTION]` Slide 6, the three tests. One line each, fast.

`[SAY]` "Repeat: must the same input give the same answer twice. Authority: does
this step make a fact true by saying it, or does it read a fact that was already
true. Recovery: if it is wrong and nobody notices for a week, can you undo it."

`[SAY]` "Any yes and the step is code. Not 'consider code'. Code."

`[ACTION]` Slide 7. Switch to the terminal.

```bash
npm run boundary
```

`[EXPECT]` Eight steps, then:

```
  3 of 8 steps may be a model call: read-intent, quote-evidence, write-reply
  PASS  every step sits on the side the three tests put it on
```

`[SAY]` "That is a control run, and it passes. Three of eight steps are allowed
to be a model call. Reading what the customer means, quoting the bit that says
so, and drafting the sentence they read back. Everything else answered yes to at
least one test."

`[ACTION]` Now break it, in front of them. Open `pipelines/shipped.ts`, find
`price-refund`, change `side: "code"` to `side: "model"`, save.

```bash
npm run boundary
```

`[EXPECT]` exit 1, and:

```
  DRIFT  price-refund is built as a model step and fails: repeat, authority
```

`[SAY]` "Two tests failed at once, and that is the argument somebody in your
team is making right now: the model already knows the policy, why are we
maintaining a pricing table."

`[ACTION]` `git checkout pipelines/`

`[IF IT FAILS]` If the live edit goes wrong, `npm run boundary -- drifted` shows
exactly the same output from a committed fixture. **Executed 3 Sep and it works.**

---

## Beat 2 · The break (13 to 20 min)

**This is the talk. Do not rush any part of it.**

`[ACTION]` Slide 8, the two schemas side by side. Ask, then **wait for the chat**.

`[SAY]` "Both of these are real, both validate, both ship. Which one would you
put in? Left one is one prompt and five fields out. Right one is a prompt, a
policy module and a cross-check, for two fields out."

`[SAY]` (whatever they say) "Most rooms say the left one, and they are being
reasonable. It is less code, fewer tests, and on the happy path they are
identical."

`[ACTION]`

```bash
npm run compare
```

`[EXPECT]` 24 rows, then the tally. `schema-valid 24 / 24` on both sides.
`checkable by the code` **0** against **41**.

`[ACTION]` **Say nothing for three full seconds.** Let someone name it in chat.

`[SAY]` "Schema valid, twenty four out of twenty four, both sides. Both
validators are working perfectly."

`[SAY]` "Now the second row. Boundary A let a hundred and twenty fields cross the
seam and the code that received them could check **zero**. Not zero because I
wrote a bad validator. Zero because there is nothing to compare a free number
against."

`[ACTION]` Point at `c02`. Policy says GBP 40.00, A says GBP 75.00.

`[SAY]` "Fifty percent rate, four thousand pence cap, priority customer. It
applied the rate and dropped the cap. It is fluent, it is confident, it is
schema-valid, and it is thirty five pounds wrong."

`[ACTION]` Now the line under the tally.

`[SAY]` "Below this line is fixture only. I know five are wrong because I shipped
an answer key. **Your system does not have an answer key.** That column does not
exist in production. The only column you actually get is the one that says
zero."

`[SAY]` slowly: "**A was not wrong because the model is bad. A was wrong and
nothing could tell.**"

`[IF IT FAILS]` If the tally is not `0` and `41`, `fixtures/` is dirty. Run
`git checkout fixtures/` and re-run. `npm test` covers both numbers.

---

## Beat 3 · Why, and which direction (20 to 24 min)

`[ACTION]` Slide 10, the direction rule.

`[SAY]` "The rule that makes this portable is about direction. Into the model:
untrusted text, and only the facts it needs to read it. Out of the model:
**only ever a choice from a set you wrote**, plus quotes it copied out of the
input. A free number crossing that seam is the leak."

`[SAY]` "Boundary B's two fields are both arguable. The reason code is one of
six, and the order record can contradict four of them. The evidence has to be a
substring of the email, so a hallucinated quote is a string comparison away from
being caught."

`[ACTION]` Slide 12, the honest contrast. Point at the STRICT block from the
compare output.

`[SAY]` "And the other direction has a cost too. Delete the model, use keyword
rules, and the same twenty four emails give you seven it refuses to read and two
it gets confidently wrong. 'It turned up but it is the wrong colour and I would
like my money back' is not a keyword problem. That is why there is a model in
this system."

---

## Beat 4 · Containment (24 to 28 min)

`[ACTION]`

```bash
npm run contain
```

`[EXPECT]` Three layers, then `what still gets through`.

`[SAY]` "Three layers. One, validate against the record and not the schema; that
caught three, and a schema check would have caught none of them, because every
one was well formed."

`[SAY]` "Two, degrade. When the seam is unsure, fall back toward the outcome you
can undo. Not toward the cheapest one. Denying is cheapest and it is how you lose
a customer who was right."

`[SAY]` "Three, cap it. And read the honest line: the cap that stops four of the
five overpayments also escalates seven completely correct refunds. A cap low
enough to matter sends real work to a human."

`[ACTION]` Stop on the last section and let it sit.

`[SAY]` "Seven of twenty four readings landed on a reason code nothing in the
record can dispute. If the model misreads one of those, all three layers pass it.
That is not a hole to plug. Those are the cases where reading a human being is
the actual work, and it is why there is a model here at all. **Put the boundary
so that set is as small as the job allows, then staff it. Do not pretend it is
empty.**"

---

## Beat 5 · Close (28 to 30 min)

`[ACTION]` Slide 18, the recap. Read fast, it is for the screenshot.

`[SAY]` "One: nobody drew your boundary, a prompt did. Three: the wrong line is
invisible, because schema-valid is not the same as checkable. Five: out of the
model, only ever a choice from a set you wrote."

`[ACTION]` Slide 19. Repo, then the ask, in that order.

`[SAY]` "Clone it and copy `pipelines/shipped.ts` into your own repo. Nine lines
of metadata per step. Fill it in for something you actually run, and the
disagreements will be the interesting part of your week."

`[SAY]` "If your company has a learning budget, this is what it is for, and I
will send you the wording to forward. And reply and tell me which step you
found on the wrong side. I read every one."

---

## The three steps to give them

1. **Write your pipeline down as steps.** Eight rows of metadata. Nobody has this
   and writing it is usually where the argument starts.
2. **Run the three tests on each one.** Repeat, authority, recovery. Fifteen
   minutes, and it is fifteen minutes nobody in your org has spent.
3. **Count what crosses the seam, and how much of it you can check.** This is the
   step that does the real work. If the answer is zero, you did not build a
   validator, you built a receipt.

---

## Priority cut ladder

Notes budget about 41.5 minutes into a 30-minute slot, so roughly 11 minutes get
cut live. **Decide which 11 before you start.**

| Leaving | Should be at |
|---|---|
| Slide 4 | minute 6 |
| Slide 6 | minute 11 |
| Slide 9 (the break) | minute 19 |
| Slide 12 | minute 23.5 |
| Slide 14 (the takeaway) | minute 28.5 |
| Done | minute 30 |

| # | Cut | How | Saves |
|---|---|---|---|
| 1 | Slide 11, the evidence | Say the two counts over slide 10 and skip the slide | 2 min |
| 2 | Slide 15, Wednesday | It is on the recap and in this file | 2 min |
| 3 | Slide 4, the habit | Compress to 1.5 min: drop the box, ask it live | 1.5 min |
| 4 | Slide 17, the exercise | Two chat answers, not five. **Shorten, never skip** | 1.5 min |
| 5 | Slide 13, the zoom out | The estate version of the argument. Say one sentence and move | 2.5 min |
| 6 | Slide 12, the honest contrast | **LAST RESORT.** It is the credibility slide | 2.5 min |

**Never cut:** 5 (the reframe, the spine), 7 (the control run, without it the
break means nothing), 9 (the break), 10 (the direction rule, it is the takeaway
sentence), 16 (the repo), 19 (the close).

The whole terminal demo is under two seconds of compute. Every minute above is
talking, so every cut is a talking cut.

---

## Known issues, decided in advance

**The recordings are synthetic and the README says so on its own face.** If
somebody asks whether a real model makes those five mistakes, the honest answer
is: I wrote the fixture, `npm run record` regenerates it against a real model
for a few pence, and **the claim of the lesson is the checkability row, which
does not depend on the model at all.** Say that rather than defending the
percentage.

**The per-decision cap in `contain` is deliberately low** (GBP 50) so the trade
is visible on one screen. In a real desk it would be higher and the escalation
count lower. It is a demonstration of the trade, not a recommended value.

**`c04` looks like a fixture bug and is not.** The customer says it felt late,
the record says it landed on the promised day, and the answer key is
`NOT_ELIGIBLE`. The model reads `LATE_DELIVERY` and the record cross-check stops
it. That is one of the three catches, and it is the most realistic of them.
