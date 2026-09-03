/**
 * Boundary B: the model reads, the code decides.
 *
 * The model still does the hard part, which is understanding a human being who
 * is annoyed and typing quickly. What it is no longer allowed to do is assert
 * anything the code cannot argue with. Two fields cross the seam: one choice
 * from a set we wrote, and verbatim spans that must exist in the input.
 *
 * The money is computed. Nobody asks the model for it.
 */
import { extractJson } from "../common/llm.ts";
import { checkReading } from "./seam.ts";
import { refundPence } from "./policy.ts";
import { REASON_CODES } from "./types.ts";
import type { Case, DecisionB, ReadingB } from "./types.ts";
import type { SeamResult } from "./seam.ts";

const SYSTEM = `You are reading a customer email for a refunds desk.
You do NOT decide anything and you do NOT calculate money.

Return JSON: {"reasonCode": one of ${REASON_CODES.join(" | ")},
"evidence": array of short spans copied VERBATIM from the email that justify
the code you chose}.

Pick the single reason the customer is actually complaining about. Copy the
evidence exactly, character for character. If nothing in the email supports a
reason, use NOT_ELIGIBLE and quote whatever they did say.`;

export function promptB(c: Case) {
  return [
    { role: "system" as const, content: SYSTEM },
    { role: "user" as const, content: `CUSTOMER EMAIL\n${c.email}` },
  ];
}

export interface OutcomeB {
  seam: SeamResult<ReadingB>;
  decision: DecisionB | null;
}

export async function runB(c: Case, now: number): Promise<OutcomeB> {
  const raw = await extractJson(`B.${c.id}`, promptB(c), { temperature: 0 });
  const seam = checkReading(raw, c);

  // The seam failed, so nothing acts. See src/contain.ts for why the fallback
  // is "escalate" and never "deny".
  if (!seam.ok || seam.value === null) return { seam, decision: null };

  const reason = seam.value.reasonCode;
  const pence = refundPence(reason, c.order, now);
  return {
    seam,
    decision: {
      decision: pence > 0 ? "refund" : "deny",
      refundPence: pence,
      reasonCode: reason,
      notifyCustomer: true,
    },
  };
}
