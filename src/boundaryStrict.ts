/**
 * Boundary STRICT: no model at all.
 *
 * This exists because the honest version of tonight's argument has to include
 * the failure mode of taking it too far. Shrink the model's job far enough and
 * you have rebuilt a keyword rules engine, and a keyword rules engine cannot
 * read "it turned up but it's the wrong colour and I'd like my money back".
 *
 * Run it on the same fixtures and count what it refuses.
 */
import { refundPence } from "./policy.ts";
import type { Case, DecisionB, ReasonCode } from "./types.ts";

const RULES: [RegExp, ReasonCode][] = [
  [/never (arrived|turned up|came)|not received|no sign of/i, "NEVER_ARRIVED"],
  [/smashed|broken|cracked|damaged|shattered/i, "DAMAGED"],
  [/wrong (item|size|colour|product)|not what i ordered/i, "WRONG_ITEM"],
  [/late|delayed|after the promised|missed the date/i, "LATE_DELIVERY"],
  [/changed my mind|don'?t want it|no longer need/i, "CHANGED_MIND"],
];

export function runStrict(
  c: Case,
  now: number,
): { decision: DecisionB | null; refused: boolean } {
  const hits = RULES.filter(([re]) => re.test(c.email));
  // Zero matches means it cannot read the email. Two or more means it cannot
  // tell which complaint is the one being made. Both go to a human.
  if (hits.length !== 1) return { decision: null, refused: true };

  const reason = hits[0]![1];
  const pence = refundPence(reason, c.order, now);
  return {
    decision: {
      decision: pence > 0 ? "refund" : "deny",
      refundPence: pence,
      reasonCode: reason,
      notifyCustomer: true,
    },
    refused: false,
  };
}
