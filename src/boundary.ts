/**
 * `npm run boundary`, draw the line, then check the line you drew.
 *
 * This is the control run. On the shipped pipeline it passes, and it has to,
 * because a checker that only ever prints red is not a checker.
 *
 *   npm run boundary              the pipeline as shipped
 *   npm run boundary -- drifted   one step moved across the line
 */
import { SHIPPED, DRIFTED } from "../pipelines/shipped.ts";
import { judgeAll } from "./tests.ts";
import { bold, cyan, dim, green, pad, red, rule, yellow } from "./ui.ts";

const which = process.argv[2] === "drifted" ? "drifted" : "shipped";
const steps = which === "drifted" ? DRIFTED : SHIPPED;

console.log();
console.log(rule(`pipeline: ${which} · refund desk · ${steps.length} steps`));
console.log();
console.log(
  dim(
    "  " +
      pad("step", 16) +
      pad("repeat?", 9) +
      pad("asserts?", 10) +
      pad("stuck?", 8) +
      pad("belongs", 9) +
      "as built",
  ),
);
console.log();

const verdicts = judgeAll(steps);
for (const v of verdicts) {
  const mark = (bad: boolean) => (bad ? red("yes") : green("no"));
  const belongs = v.belongs === "code" ? cyan("code") : yellow("model");
  const built = v.drift ? red(v.step.side + "   <-- drift") : dim(v.step.side);
  console.log(
    "  " +
      pad(bold(v.step.id), 16) +
      pad(mark(v.step.mustRepeat), 9) +
      pad(mark(v.step.asserts), 10) +
      pad(mark(!v.step.reversible), 8) +
      pad(belongs, 9) +
      built,
  );
  console.log(dim("    " + v.step.what));
}

console.log();
const drifted = verdicts.filter((v) => v.drift);
const modelSteps = verdicts.filter((v) => v.belongs === "model");

console.log(rule("the line"));
console.log(
  `  ${modelSteps.length} of ${verdicts.length} steps may be a model call: ` +
    modelSteps.map((v) => bold(v.step.id)).join(", "),
);
console.log(
  dim(
    "  every other step said yes to at least one test, so it is code, whatever that costs.",
  ),
);
console.log();

if (drifted.length === 0) {
  console.log(green("  PASS") + "  every step sits on the side the three tests put it on");
  console.log();
  process.exit(0);
}

for (const v of drifted) {
  console.log(
    red("  DRIFT") +
      `  ${bold(v.step.id)} is built as a ${v.step.side} step and fails: ${v.failed.join(", ")}`,
  );
  console.log(dim(`         ${v.step.what}`));
}
console.log();
console.log(
  `  ${red(String(drifted.length))} step on the wrong side of the line. This is the check you want in CI.`,
);
console.log();
process.exit(1);
