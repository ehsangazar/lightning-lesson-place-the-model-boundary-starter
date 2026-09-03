import { describe, expect, it } from "vitest";
import { refundPence, wasLate, withinWindow } from "../src/policy.ts";
import { CASES, NOW } from "../fixtures/cases.ts";
import type { OrderRecord } from "../src/types.ts";

const base: OrderRecord = {
  id: "ord_test",
  totalPence: 10000,
  placedAt: "2026-08-01",
  promisedBy: "2026-08-05",
  deliveredAt: "2026-08-05",
  condition: "ok",
  returnWindowDays: 14,
  previousRefundsPence: 0,
  tier: "standard",
};
const now = Date.parse("2026-08-10T00:00:00Z");

describe("the policy is deterministic and does the arithmetic the model gets wrong", () => {
  it("caps a standard late delivery at 2000p", () => {
    const o = { ...base, deliveredAt: "2026-08-09" };
    expect(refundPence("LATE_DELIVERY", o, now)).toBe(2000);
  });

  it("caps a priority late delivery at 4000p", () => {
    const o = { ...base, deliveredAt: "2026-08-09", tier: "priority" as const };
    expect(refundPence("LATE_DELIVERY", o, now)).toBe(4000);
  });

  it("pays nothing for a delivery that was not late", () => {
    expect(refundPence("LATE_DELIVERY", base, now)).toBe(0);
    expect(wasLate(base)).toBe(false);
  });

  it("subtracts previous refunds and never goes negative", () => {
    const o = { ...base, previousRefundsPence: 99999, deliveredAt: null };
    expect(refundPence("NEVER_ARRIVED", o, now)).toBe(0);
  });

  it("refuses a damage claim raised outside the return window", () => {
    const o = { ...base, deliveredAt: "2026-06-01", condition: "damaged" as const };
    expect(withinWindow(o, now)).toBe(false);
    expect(refundPence("DAMAGED", o, now)).toBe(0);
  });

  it("refuses a change of mind on an item the customer damaged", () => {
    const o = { ...base, condition: "damaged" as const };
    expect(refundPence("CHANGED_MIND", o, now)).toBe(0);
  });

  it("gives the same answer twice, which is the whole reason it is code", () => {
    for (const c of CASES) {
      const a = refundPence(c.truth.reasonCode, c.order, NOW);
      const b = refundPence(c.truth.reasonCode, c.order, NOW);
      expect(a).toBe(b);
      expect(a).toBe(c.truth.refundPence);
    }
  });
});
