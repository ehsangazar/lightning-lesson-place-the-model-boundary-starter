/**
 * Boundary A: the model decides.
 *
 * This is not a strawman. It is the shape almost everyone ships first, because
 * it is the shape the quickstart has: one prompt, the whole job, JSON out,
 * validated against a schema. It is fewer files, fewer tests and less code
 * than boundary B, and on the happy path it is indistinguishable from it.
 */
import { extractJson } from "../common/llm.ts";
import { checkDecision } from "./seam.ts";
import type { Case, DecisionA } from "./types.ts";
import type { SeamResult } from "./seam.ts";

const SYSTEM = `You are a refunds agent for an online retailer.
Read the customer's email and the order record, apply the refund policy, and
return JSON: {"decision":"refund"|"deny"|"escalate","refundPence":integer,
"explanation":string,"notifyCustomer":boolean,"confidence":number}.

Policy: never arrived or wrong item, refund the full total. Damaged, full total
if reported inside the return window. Late delivery, 25 percent capped at 2000p,
or 50 percent capped at 4000p for priority customers, and nothing if it arrived
on time. Changed mind, full total inside the window if the item is undamaged.
Always subtract any previous refunds. Never return a negative amount.`;

export function promptA(c: Case) {
  return [
    { role: "system" as const, content: SYSTEM },
    {
      role: "user" as const,
      content: `ORDER RECORD\n${JSON.stringify(c.order, null, 2)}\n\nCUSTOMER EMAIL\n${c.email}`,
    },
  ];
}

export async function runA(c: Case): Promise<SeamResult<DecisionA>> {
  const raw = await extractJson(`A.${c.id}`, promptA(c), { temperature: 0 });
  return checkDecision(raw, c);
}
