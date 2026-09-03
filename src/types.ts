/** The six things a refund can be. A closed set, written by us, not by a model. */
export const REASON_CODES = [
  "NEVER_ARRIVED",
  "DAMAGED",
  "WRONG_ITEM",
  "LATE_DELIVERY",
  "CHANGED_MIND",
  "NOT_ELIGIBLE",
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

/** What the warehouse and the ledger already know. Facts, not opinions. */
export interface OrderRecord {
  id: string;
  totalPence: number;
  placedAt: string;
  promisedBy: string;
  /** null means it never turned up. */
  deliveredAt: string | null;
  condition: "ok" | "damaged" | "wrong_item";
  returnWindowDays: number;
  previousRefundsPence: number;
  tier: "standard" | "priority";
}

export interface Case {
  id: string;
  /** The messy part. Untrusted free text a human typed. */
  email: string;
  order: OrderRecord;
  /**
   * The answer key. This exists because it is a fixture. Production has no
   * such column, which is the single most important sentence in this repo.
   */
  truth: { reasonCode: ReasonCode; refundPence: number };
}

/** What boundary A lets the model emit. Five fields, all of them assertions. */
export interface DecisionA {
  decision: "refund" | "deny" | "escalate";
  refundPence: number;
  explanation: string;
  notifyCustomer: boolean;
  confidence: number;
}

/** What boundary B lets the model emit. Two fields, both checkable. */
export interface ReadingB {
  reasonCode: ReasonCode;
  /** Verbatim spans from the email. Verbatim is what makes this checkable. */
  evidence: string[];
}

/** What boundary B's CODE emits, having read the model's reading. */
export interface DecisionB {
  decision: "refund" | "deny" | "escalate";
  refundPence: number;
  reasonCode: ReasonCode;
  notifyCustomer: boolean;
}

/** How a single field of an output came to exist, and who can check it. */
export type Provenance =
  /** Our code derived it from the record. Wrong means we have a bug. */
  | "computed"
  /** The model asserted it, and the record can contradict it. */
  | "cross-checkable"
  /** The model asserted it, and nothing we hold can disagree. */
  | "trusted";

export interface FieldVerdict {
  field: string;
  provenance: Provenance;
  /** Populated for cross-checkable fields only. */
  contradiction?: string;
}
