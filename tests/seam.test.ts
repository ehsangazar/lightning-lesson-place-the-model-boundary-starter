import { describe, expect, it } from "vitest";
import { checkDecision, checkReading } from "../src/seam.ts";
import { caseById } from "../fixtures/cases.ts";

describe("the seam checks claims, not shapes", () => {
  const c = caseById("c01");

  it("accepts a well-formed reading that the record agrees with", () => {
    const r = checkReading(
      { reasonCode: "LATE_DELIVERY", evidence: ["it finally showed up four days late"] },
      c,
    );
    expect(r.ok).toBe(true);
    expect(r.problems).toEqual([]);
  });

  it("rejects a reason code outside the set we wrote", () => {
    const r = checkReading({ reasonCode: "GOODWILL", evidence: ["late"] }, c);
    expect(r.ok).toBe(false);
    expect(r.shapeOk).toBe(false);
  });

  it("rejects a citation that is not in the email, even when the code is right", () => {
    const r = checkReading(
      { reasonCode: "LATE_DELIVERY", evidence: ["the courier apologised"] },
      c,
    );
    expect(r.ok).toBe(false);
    // The shape was perfect. Only the claim was false.
    expect(r.shapeOk).toBe(true);
    expect(r.problems[0]).toContain("not present in the email");
  });

  it("rejects a reason code the order record contradicts", () => {
    const onTime = caseById("c04");
    const r = checkReading(
      { reasonCode: "LATE_DELIVERY", evidence: ["says delivered on the day you promised"] },
      onTime,
    );
    expect(r.ok).toBe(false);
    expect(r.shapeOk).toBe(true);
    expect(r.problems.join(" ")).toContain("record says delivered");
  });

  it("marks the two unfalsifiable codes as trusted rather than pretending", () => {
    const mind = caseById("c17");
    const r = checkReading(
      { reasonCode: "CHANGED_MIND", evidence: ["I've just changed my mind"] },
      mind,
    );
    expect(r.ok).toBe(true);
    expect(r.verdicts.find((v) => v.field === "reasonCode")!.provenance).toBe("trusted");
  });
});

describe("boundary A's seam is a schema check and cannot be more than that", () => {
  const c = caseById("c02");

  it("passes a confident, well-formed, financially wrong decision", () => {
    const r = checkDecision(
      {
        decision: "refund",
        refundPence: 7500, // policy says 4000
        explanation: "Refund of GBP 75.00 approved under the late delivery rule.",
        notifyCustomer: true,
        confidence: 0.94,
      },
      c,
    );
    expect(r.ok).toBe(true);
    expect(r.problems).toEqual([]);
  });

  it("can check nothing: every field it receives is trusted", () => {
    const r = checkDecision(
      {
        decision: "refund",
        refundPence: 999999,
        explanation: "",
        notifyCustomer: true,
        confidence: 1,
      },
      c,
    );
    expect(r.ok).toBe(true);
    expect(r.verdicts.every((v) => v.provenance === "trusted")).toBe(true);
    expect(r.verdicts.filter((v) => v.provenance === "cross-checkable")).toHaveLength(0);
  });
});
