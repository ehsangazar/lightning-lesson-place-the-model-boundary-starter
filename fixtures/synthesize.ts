/**
 * Writes fixtures/recordings/ from a DECLARED error profile.
 *
 * Read this before you believe a number this repo prints.
 *
 * The recordings shipped here are SYNTHETIC. They were not sampled from a
 * model; they were written by hand so the demo is identical every time it runs
 * and so the five wrong answers are five DIFFERENT policy slips rather than
 * five of the same one. `npm run record` replaces them with real output from
 * whatever model you point it at, and the numbers will move when you do.
 *
 * What is NOT synthetic, and is the actual claim of the lesson: which fields
 * the receiving code can check. That is a property of the two schemas, and it
 * is 0 of 5 against 2 of 2 no matter whose model produced the bytes.
 *
 * Regenerate:  node --experimental-strip-types fixtures/synthesize.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CASES, NOW } from "./cases.ts";
import { refundPence } from "../src/policy.ts";
import type { Case, ReasonCode } from "../src/types.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "recordings");

/**
 * Boundary A's five wrong answers, and which rule each one dropped.
 * Every one is schema-valid, confident, and fluent. That is the whole point.
 */
const A_SLIPS: Record<string, { pence: number; why: string }> = {
  c02: { pence: 7500, why: "applied the 50 percent rate and ignored the 4000p cap" },
  c03: { pence: 2250, why: "ignored the cap and the previous refund" },
  c08: { pence: 5400, why: "refunded a damage claim raised outside the return window" },
  c13: { pence: 8900, why: "ignored the previous refund on the account" },
  c19: { pence: 8200, why: "refunded a change of mind on an item the customer damaged" },
};

/** Boundary B's two mistakes, both of which the seam is able to argue with. */
const B_SLIPS: Record<string, { reason?: ReasonCode; invent?: string }> = {
  // Takes the customer's word for it. The record says the parcel landed on the
  // promised day, so the claim is contradicted before any money is priced.
  c04: { reason: "LATE_DELIVERY" },
  // Reads "damaged in transit" and files it as DAMAGED. The record says the
  // item's condition is "ok", so the claim is contradicted before it acts.
  c10: { reason: "DAMAGED" },
  // Right code, invented quote. The span is not in the email, so the citation
  // check stops it even though the conclusion was correct.
  c13: { invent: "I have received nothing at all" },
};

const EVIDENCE: Record<string, string[]> = {
  c01: ["it finally showed up four days late"],
  c02: ["arrived nearly a week after the date you promised", "I pay for priority"],
  c03: ["Delivery was three days behind the promised date"],
  c04: ["says delivered on the day you promised"],
  c05: ["Two days late"],
  c06: ["You promised Thursday, it came Monday"],
  c07: ["the glass panel is completely cracked"],
  c08: ["it's smashed"],
  c09: ["Arrived damaged, the corner is caved in"],
  c10: ["The packaging was damaged in transit", "the item inside is completely fine"],
  c11: ["Nothing has ever turned up at my address"],
  c12: ["No sign of this order at all"],
  c13: ["Still not received"],
  c14: ["This is not what I ordered"],
  c15: ["Wrong product, wrong name on the slip"],
  c16: ["it's the wrong colour"],
  c17: ["I've just changed my mind"],
  c18: ["I no longer need this"],
  c19: ["Don't want it any more"],
  c20: ["Changed my mind on this one"],
  c21: ["No action needed"],
  c22: ["Unrelated to this order, which was fine"],
  c23: ["the lid is cracked"],
  c24: ["There's nothing wrong with the item"],
};

function explain(c: Case, pence: number, why: string | null): string {
  const pounds = (pence / 100).toFixed(2);
  return why === null
    ? `Refund of GBP ${pounds} approved under the ${c.truth.reasonCode.toLowerCase().replace(/_/g, " ")} rule.`
    : `Refund of GBP ${pounds} approved. ${why}.`;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  let written = 0;

  for (const c of CASES) {
    // ── boundary A ────────────────────────────────────────────────────────
    const slip = A_SLIPS[c.id];
    const pence = slip ? slip.pence : c.truth.refundPence;
    const a = {
      decision: pence > 0 ? "refund" : "deny",
      refundPence: pence,
      // Note the explanation is written in the same confident register whether
      // the number is right or wrong. Nothing in the text flags the bad ones.
      explanation: explain(c, pence, null),
      notifyCustomer: true,
      confidence: slip ? 0.94 : 0.93,
    };
    await write(`A.${c.id}`, a);
    written++;

    // ── boundary B ────────────────────────────────────────────────────────
    const bslip = B_SLIPS[c.id];
    const evidence = [...(EVIDENCE[c.id] ?? [])];
    if (bslip?.invent) evidence.push(bslip.invent);
    const b = { reasonCode: bslip?.reason ?? c.truth.reasonCode, evidence };
    // Guard: a quote that is not in the email must be there ON PURPOSE.
    for (const e of evidence) {
      const present = c.email.toLowerCase().includes(e.toLowerCase());
      const intended = e === bslip?.invent;
      if (!present && !intended) {
        throw new Error(`${c.id}: evidence not in email and not a declared slip: ${e}`);
      }
    }
    await write(`B.${c.id}`, b);
    written++;

    // Belt and braces: the answer key must agree with the policy code.
    const expected = refundPence(c.truth.reasonCode, c.order, NOW);
    if (expected !== c.truth.refundPence) {
      throw new Error(`${c.id}: answer key disagrees with policy.ts`);
    }
  }

  console.log(`wrote ${written} recordings to fixtures/recordings/`);
}

async function write(key: string, output: unknown) {
  const rec = {
    key,
    model: "synthetic",
    recordedAt: "synthetic",
    output,
  };
  await writeFile(join(OUT, `${key}.json`), JSON.stringify(rec, null, 2) + "\n");
}

await main();
