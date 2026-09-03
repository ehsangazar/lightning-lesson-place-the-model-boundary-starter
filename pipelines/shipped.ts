/**
 * The refund desk as it is actually wired, declared as data.
 *
 * This file is the deliverable of the whole lesson. It is nine lines of
 * metadata per step, it lives next to the code, and it is the thing you can
 * open a pull request with on Wednesday. `npm run boundary` reads it and tells
 * you whether the line you drew is the line the three tests would have drawn.
 */
import type { Step } from "../src/tests.ts";

export const SHIPPED: Step[] = [
  {
    id: "ingest",
    what: "accept the inbound email, strip attachments, cap the length",
    side: "code",
    mustRepeat: true,
    asserts: false,
    reversible: true,
  },
  {
    id: "load-order",
    what: "fetch the order record from the ledger",
    side: "code",
    mustRepeat: true,
    asserts: false,
    reversible: true,
  },
  {
    id: "read-intent",
    what: "read what the customer is actually complaining about",
    side: "model",
    mustRepeat: false,
    asserts: false,
    reversible: true,
  },
  {
    id: "quote-evidence",
    what: "copy the spans of the email that justify that reading",
    side: "model",
    mustRepeat: false,
    asserts: false,
    reversible: true,
  },
  {
    id: "check-claim",
    what: "test the reading against the order record and the email text",
    side: "code",
    mustRepeat: true,
    asserts: false,
    reversible: true,
  },
  {
    id: "price-refund",
    what: "compute what the policy owes for that reason code",
    side: "code",
    mustRepeat: true,
    asserts: true,
    reversible: true,
  },
  {
    id: "authorise",
    what: "move the money",
    side: "code",
    mustRepeat: true,
    asserts: true,
    reversible: false,
  },
  {
    id: "write-reply",
    what: "draft the sentence the customer reads",
    side: "model",
    mustRepeat: false,
    asserts: false,
    reversible: true,
  },
];

/**
 * The same pipeline with one step moved across the line, which is what happens
 * in real life when somebody says "the model already knows the policy, why are
 * we maintaining a pricing table". Used as the on-air fallback if editing
 * SHIPPED live goes wrong: `npm run boundary -- drifted`.
 */
export const DRIFTED: Step[] = SHIPPED.map((s) =>
  s.id === "price-refund" ? { ...s, side: "model" as const } : s,
);
