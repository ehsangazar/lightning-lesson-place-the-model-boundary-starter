/**
 * The three tests. Six lines of code and the entire first objective.
 *
 * Every step in a pipeline gets asked three questions. Any yes means the step
 * belongs in code, whatever it would cost you in cleverness to put it there.
 *
 *   1 · REPEAT     Must the same input give the same answer twice?
 *   2 · AUTHORITY  Does the step make a fact true by saying it, rather than
 *                  reading a fact that was already true?
 *   3 · RECOVERY   If it is wrong and nobody notices for a week, can you undo
 *                  it cheaply?
 *
 * Test 2 is the one nobody runs and the one that decides this lesson. "The
 * customer is owed 4000 pence" is not read out of the email. It becomes true
 * because something said it. That is an assertion, and assertions belong to
 * whichever component you are willing to be audited on.
 */
export interface Step {
  id: string;
  what: string;
  /** Where this step is implemented today. */
  side: "code" | "model";
  mustRepeat: boolean;
  asserts: boolean;
  reversible: boolean;
}

export type Side = "code" | "model";

export interface Verdict {
  step: Step;
  belongs: Side;
  failed: ("repeat" | "authority" | "recovery")[];
  drift: boolean;
}

export function judge(step: Step): Verdict {
  const failed: Verdict["failed"] = [];
  if (step.mustRepeat) failed.push("repeat");
  if (step.asserts) failed.push("authority");
  if (!step.reversible) failed.push("recovery");
  const belongs: Side = failed.length > 0 ? "code" : "model";
  return { step, belongs, failed, drift: belongs !== step.side };
}

export function judgeAll(steps: Step[]): Verdict[] {
  return steps.map(judge);
}
