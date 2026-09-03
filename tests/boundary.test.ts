import { describe, expect, it } from "vitest";
import { judge, judgeAll } from "../src/tests.ts";
import { DRIFTED, SHIPPED } from "../pipelines/shipped.ts";

describe("the three tests", () => {
  it("sends anything that must repeat to code", () => {
    const v = judge({
      id: "x", what: "", side: "model",
      mustRepeat: true, asserts: false, reversible: true,
    });
    expect(v.belongs).toBe("code");
    expect(v.failed).toContain("repeat");
    expect(v.drift).toBe(true);
  });

  it("sends anything that asserts a fact to code", () => {
    const v = judge({
      id: "x", what: "", side: "model",
      mustRepeat: false, asserts: true, reversible: true,
    });
    expect(v.belongs).toBe("code");
    expect(v.failed).toContain("authority");
  });

  it("sends anything irreversible to code", () => {
    const v = judge({
      id: "x", what: "", side: "model",
      mustRepeat: false, asserts: false, reversible: false,
    });
    expect(v.belongs).toBe("code");
    expect(v.failed).toContain("recovery");
  });

  it("leaves reading, judging and drafting to the model", () => {
    const v = judge({
      id: "x", what: "", side: "model",
      mustRepeat: false, asserts: false, reversible: true,
    });
    expect(v.belongs).toBe("model");
    expect(v.drift).toBe(false);
  });
});

describe("the shipped pipeline", () => {
  it("has no drift, so the control run passes", () => {
    expect(judgeAll(SHIPPED).filter((v) => v.drift)).toHaveLength(0);
  });

  it("allows exactly three model steps", () => {
    const model = judgeAll(SHIPPED).filter((v) => v.belongs === "model").map((v) => v.step.id);
    expect(model).toEqual(["read-intent", "quote-evidence", "write-reply"]);
  });

  it("catches the one step moved across the line", () => {
    const drift = judgeAll(DRIFTED).filter((v) => v.drift);
    expect(drift).toHaveLength(1);
    expect(drift[0]!.step.id).toBe("price-refund");
  });
});
