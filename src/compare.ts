/**
 * `npm run compare`, the same twenty-four emails, through two boundaries.
 *
 * Both placements are real. Both use the same model, the same fixtures and a
 * schema validator that is doing its job properly. On the happy path you
 * cannot tell them apart, which is why boundary A gets shipped.
 *
 * The row to read is not "wrong". It is "checkable by the receiving code",
 * because that is the only row you also have in production. The answer key at
 * the bottom of this file is a fixture. Your system does not have one.
 */
import { CASES, NOW, caseById } from "../fixtures/cases.ts";
import { runA } from "./boundaryA.ts";
import { runB } from "./boundaryB.ts";
import { runStrict } from "./boundaryStrict.ts";
import { mode } from "../common/llm.ts";
import { bold, cyan, dim, gbp, green, pad, padLeft, red, rule, yellow } from "./ui.ts";

const only = process.argv[2];
const cases = only ? [caseById(only)] : CASES;

interface Tally {
  schemaValid: number;
  checkableFields: number;
  modelFields: number;
  stoppedAtSeam: number;
  wrong: number;
  wrongPence: number;
}

const A: Tally = { schemaValid: 0, checkableFields: 0, modelFields: 0, stoppedAtSeam: 0, wrong: 0, wrongPence: 0 };
const B: Tally = { schemaValid: 0, checkableFields: 0, modelFields: 0, stoppedAtSeam: 0, wrong: 0, wrongPence: 0 };

console.log();
console.log(rule(`compare · ${cases.length} cases · llm mode: ${mode()}`));
console.log();
console.log(
  dim(
    "  " +
      pad("case", 7) +
      padLeft("policy", 11) +
      padLeft("A says", 11) +
      padLeft("B says", 11) +
      "  seam",
  ),
);
console.log();

for (const c of cases) {
  const a = await runA(c);
  const b = await runB(c, NOW);

  // ── boundary A ──────────────────────────────────────────────────────────
  if (a.shapeOk) A.schemaValid++;
  A.modelFields += a.verdicts.length;
  A.checkableFields += a.verdicts.filter((v) => v.provenance === "cross-checkable").length;
  if (!a.ok) A.stoppedAtSeam++;
  const aPence = a.value?.refundPence ?? null;
  const aWrong = aPence !== null && aPence !== c.truth.refundPence;
  if (aWrong) {
    A.wrong++;
    A.wrongPence += Math.abs(aPence - c.truth.refundPence);
  }

  // ── boundary B ──────────────────────────────────────────────────────────
  if (b.seam.verdicts.length > 0) {
    B.modelFields += b.seam.verdicts.length;
    B.checkableFields += b.seam.verdicts.filter((v) => v.provenance === "cross-checkable").length;
  }
  if (b.seam.shapeOk) B.schemaValid++;
  if (!b.seam.ok) B.stoppedAtSeam++;
  const bPence = b.decision?.refundPence ?? null;
  const bWrong = bPence !== null && bPence !== c.truth.refundPence;
  if (bWrong) {
    B.wrong++;
    B.wrongPence += Math.abs(bPence - c.truth.refundPence);
  }

  const seam = b.seam.ok
    ? dim("clean")
    : red("STOPPED") + dim(" " + b.seam.problems[0]!.slice(0, 46));

  console.log(
    "  " +
      pad(bold(c.id), 7) +
      padLeft(dim(gbp(c.truth.refundPence)), 11) +
      padLeft(aWrong ? red(gbp(aPence!)) : gbp(aPence ?? 0), 11) +
      padLeft(bPence === null ? yellow("human") : gbp(bPence), 11) +
      "  " +
      seam,
  );
}

console.log();
console.log(rule("the tally"));
console.log();

const row = (label: string, a: string, b: string, note = "") =>
  console.log("  " + pad(label, 34) + padLeft(a, 11) + padLeft(b, 13) + dim("   " + note));

console.log("  " + pad("", 34) + padLeft(bold("boundary A"), 11) + padLeft(bold("boundary B"), 13));
console.log("  " + pad("", 34) + padLeft(dim("decides"), 11) + padLeft(dim("reads"), 13));
console.log();
row("schema-valid", `${A.schemaValid} / ${cases.length}`, `${B.schemaValid} / ${cases.length}`, "both validators work");
row(
  "model fields crossing the seam",
  String(A.modelFields),
  String(B.modelFields),
  "5 per case vs 2 per case",
);
row(
  "of those, checkable by the code",
  green(String(A.checkableFields)),
  green(String(B.checkableFields)),
  "the row you also get in production",
);
row("stopped at the seam", String(A.stoppedAtSeam), String(B.stoppedAtSeam), "before anything acted");
console.log();
console.log(dim("  ---- below this line is fixture-only. Production has no answer key. ----"));
row("wrong against the answer key", red(String(A.wrong)), green(String(B.wrong)));
row("money moved wrongly", red(gbp(A.wrongPence)), green(gbp(B.wrongPence)));
console.log();

console.log(
  "  " +
    cyan("Boundary A") +
    ` let ${A.modelFields} fields cross and could check ${A.checkableFields} of them.`,
);
console.log(
  "  " +
    cyan("Boundary B") +
    ` let ${B.modelFields} cross and could check ${B.checkableFields}. It computed the money itself.`,
);
console.log();
console.log(
  bold("  A was not wrong because the model is bad. A was wrong and nothing could tell."),
);
console.log();

// ── and the other direction ────────────────────────────────────────────────
// Shrinking the model's job is not free, and the failure mode of overdoing it
// belongs in the same output as the failure mode of underdoing it.
const strict = cases.map((c) => ({ c, s: runStrict(c, NOW) }));
const refused = strict.filter((x) => x.s.refused);
const strictWrong = strict.filter(
  (x) => !x.s.refused && x.s.decision!.refundPence !== x.c.truth.refundPence,
);
console.log(rule("boundary STRICT · no model at all"));
console.log();
console.log(
  `  Same policy code, same records, keyword rules instead of a model. It refuses ` +
    `${bold(String(refused.length))} of ${cases.length} emails it cannot read,`,
);
console.log(
  `  and it is confidently wrong on ${bold(String(strictWrong.length))} more` +
    dim(strictWrong.length ? ` (${strictWrong.map((x) => x.c.id).join(", ")}).` : "."),
);
console.log();
console.log(
  dim("  Push the boundary far enough and you have rebuilt a rules engine, which cannot read"),
);
console.log(dim("  \"it turned up but it is the wrong colour\". Both directions have a cost."));
console.log();
