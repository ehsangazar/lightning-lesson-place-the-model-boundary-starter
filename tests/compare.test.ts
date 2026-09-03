/**
 * These lock the numbers the deck puts on a slide. If a fixture changes and one
 * of these fails, the slide is now wrong and this is where you find out.
 */
import { describe, expect, it } from "vitest";
import { CASES, NOW } from "../fixtures/cases.ts";
import { runA } from "../src/boundaryA.ts";
import { runB } from "../src/boundaryB.ts";

describe("the tally the lesson claims", () => {
  it("is 24 cases", () => {
    expect(CASES).toHaveLength(24);
  });

  it("lets 5 fields cross at boundary A and can check none of them", async () => {
    let fields = 0;
    let checkable = 0;
    for (const c of CASES) {
      const a = await runA(c);
      expect(a.shapeOk).toBe(true);
      fields += a.verdicts.length;
      checkable += a.verdicts.filter((v) => v.provenance === "cross-checkable").length;
    }
    expect(fields).toBe(120);
    expect(checkable).toBe(0);
  });

  it("lets 2 fields cross at boundary B and can check 41 of the 48", async () => {
    let fields = 0;
    let checkable = 0;
    for (const c of CASES) {
      const b = await runB(c, NOW);
      fields += b.seam.verdicts.length;
      checkable += b.seam.verdicts.filter((v) => v.provenance === "cross-checkable").length;
    }
    expect(fields).toBe(48);
    expect(checkable).toBe(41);
  });

  it("has boundary A wrong on 5 cases, moving GBP 208.50", async () => {
    let wrong = 0;
    let pence = 0;
    for (const c of CASES) {
      const a = await runA(c);
      const got = a.value!.refundPence;
      if (got !== c.truth.refundPence) {
        wrong++;
        pence += Math.abs(got - c.truth.refundPence);
      }
    }
    expect(wrong).toBe(5);
    expect(pence).toBe(20850);
  });

  it("stops 3 readings at boundary B and pays nothing wrongly", async () => {
    let stopped = 0;
    let wrong = 0;
    for (const c of CASES) {
      const b = await runB(c, NOW);
      if (!b.seam.ok) stopped++;
      else if (b.decision!.refundPence !== c.truth.refundPence) wrong++;
    }
    expect(stopped).toBe(3);
    expect(wrong).toBe(0);
  });
});
