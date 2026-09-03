/**
 * The seam. Everything the model says arrives here, and this file decides what
 * is allowed through.
 *
 * The interesting function is `checkReading`. It is not a schema validator.
 * A schema tells you the shape is right; this asks whether the CLAIM is
 * contradicted by something we already hold. Those are different questions and
 * only the second one catches a confident wrong answer.
 *
 * Note what `checkDecision` cannot do. It is the same length as its sibling
 * and it finds nothing, ever, because boundary A's output contains no field
 * this codebase has an independent opinion about.
 */
import { REASON_CODES } from "./types.ts";
import type {
  Case,
  DecisionA,
  FieldVerdict,
  OrderRecord,
  ReadingB,
  ReasonCode,
} from "./types.ts";
import { wasLate } from "./policy.ts";

export interface SeamResult<T> {
  /** Nothing to argue with: shape is right AND no claim is contradicted. */
  ok: boolean;
  /** Shape alone. This is what a schema validator gives you, and only this. */
  shapeOk: boolean;
  value: T | null;
  verdicts: FieldVerdict[];
  problems: string[];
}

/** Whitespace is normalised before comparing. Nothing else is. */
function norm(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Four of the six reason codes can be contradicted by the order record. Two
 * cannot, and that is not a gap in this function: those two are exactly where
 * the model's judgement is genuinely load-bearing, which is the argument for
 * putting the boundary where it is rather than deleting the model.
 */
export function contradiction(
  reason: ReasonCode,
  o: OrderRecord,
): string | undefined {
  switch (reason) {
    case "NEVER_ARRIVED":
      return o.deliveredAt === null
        ? undefined
        : `record says delivered ${o.deliveredAt}`;
    case "DAMAGED":
      return o.condition === "damaged"
        ? undefined
        : `record says condition "${o.condition}"`;
    case "WRONG_ITEM":
      return o.condition === "wrong_item"
        ? undefined
        : `record says condition "${o.condition}"`;
    case "LATE_DELIVERY":
      return wasLate(o)
        ? undefined
        : `record says delivered ${o.deliveredAt} against a promise of ${o.promisedBy}`;
    case "CHANGED_MIND":
    case "NOT_ELIGIBLE":
      // Nothing in the record can disagree. Unfalsifiable, and honest about it.
      return undefined;
  }
}

export function crossCheckable(reason: ReasonCode): boolean {
  return reason !== "CHANGED_MIND" && reason !== "NOT_ELIGIBLE";
}

/** Boundary B: two model fields, and both of them can be argued with. */
export function checkReading(raw: unknown, c: Case): SeamResult<ReadingB> {
  const problems: string[] = [];
  const verdicts: FieldVerdict[] = [];
  const r = raw as Partial<ReadingB> | null;

  if (r === null || typeof r !== "object") {
    return { ok: false, shapeOk: false, value: null, verdicts, problems: ["not an object"] };
  }

  const shapeProblems: string[] = [];

  // 1 · closed set. Not "a string", one of six things we wrote down.
  const reason = r.reasonCode as ReasonCode | undefined;
  if (reason === undefined || !REASON_CODES.includes(reason)) {
    shapeProblems.push(`reasonCode ${JSON.stringify(r.reasonCode)} is not in the set`);
  }

  // 2 · every quoted span must actually be in the email. Verbatim is what
  //     makes a citation checkable, and it is a substring test, not a vibe.
  const evidence = Array.isArray(r.evidence) ? r.evidence : [];
  if (!Array.isArray(r.evidence)) shapeProblems.push("evidence is not an array");
  if (evidence.length === 0) shapeProblems.push("no evidence quoted");
  const haystack = norm(c.email);
  const invented = evidence.filter((e) => !haystack.includes(norm(String(e))));
  for (const e of invented) {
    problems.push(`evidence not present in the email: ${JSON.stringify(e)}`);
  }
  verdicts.push({
    field: "evidence",
    provenance: "cross-checkable",
    contradiction: invented.length > 0 ? `${invented.length} invented span(s)` : undefined,
  });

  // 3 · the claim against the record.
  if (reason !== undefined && REASON_CODES.includes(reason)) {
    const contra = contradiction(reason, c.order);
    verdicts.unshift({
      field: "reasonCode",
      provenance: crossCheckable(reason) ? "cross-checkable" : "trusted",
      contradiction: contra,
    });
    if (contra) problems.push(`reasonCode ${reason}: ${contra}`);
  } else {
    verdicts.unshift({ field: "reasonCode", provenance: "cross-checkable" });
  }

  problems.unshift(...shapeProblems);
  const ok = problems.length === 0;
  return {
    ok,
    shapeOk: shapeProblems.length === 0,
    value: ok ? { reasonCode: reason as ReasonCode, evidence } : null,
    verdicts,
    problems,
  };
}

/**
 * Boundary A: five model fields, and the schema is the only thing standing
 * between them and a payment rail.
 *
 * Read the verdicts this returns. Every one says "trusted". There is no bug
 * here to fix; the code genuinely has nothing to check a free number against.
 */
export function checkDecision(raw: unknown, _c: Case): SeamResult<DecisionA> {
  const problems: string[] = [];
  const d = raw as Partial<DecisionA> | null;

  if (d === null || typeof d !== "object") {
    return { ok: false, shapeOk: false, value: null, verdicts: [], problems: ["not an object"] };
  }

  // Shape only. This is a real validator and it is doing its job properly.
  if (!["refund", "deny", "escalate"].includes(String(d.decision))) {
    problems.push(`decision ${JSON.stringify(d.decision)} is not in the set`);
  }
  if (typeof d.refundPence !== "number" || !Number.isInteger(d.refundPence)) {
    problems.push("refundPence is not an integer");
  }
  if (typeof d.explanation !== "string") problems.push("explanation missing");
  if (typeof d.notifyCustomer !== "boolean") problems.push("notifyCustomer missing");
  if (typeof d.confidence !== "number") problems.push("confidence missing");

  const verdicts: FieldVerdict[] = [
    { field: "decision", provenance: "trusted" },
    { field: "refundPence", provenance: "trusted" },
    { field: "explanation", provenance: "trusted" },
    { field: "notifyCustomer", provenance: "trusted" },
    { field: "confidence", provenance: "trusted" },
  ];

  const ok = problems.length === 0;
  // For boundary A these are the same number, and that is the finding: the
  // schema is the only opinion this code is capable of having.
  return { ok, shapeOk: ok, value: ok ? (d as DecisionA) : null, verdicts, problems };
}
