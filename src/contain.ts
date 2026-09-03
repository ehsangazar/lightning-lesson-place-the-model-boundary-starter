/**
 * `npm run contain`, the third objective, in three layers.
 *
 * Placing the boundary well shrinks how often the model is wrong in a way that
 * matters. It does not get you to zero, and a talk that stops at placement is
 * only two thirds honest. So: what catches a bad answer, what happens when
 * something is caught, and how much damage the seam is physically able to do.
 *
 *   1 · VALIDATE   at the seam, against the record, not just the schema
 *   2 · DEGRADE    fall back toward the reversible outcome, never the cheap one
 *   3 · CONTAIN    cap what a single decision, and an hour of them, can move
 *
 * The last section is the one worth reading twice. It is the failure that gets
 * through all three.
 */
import { CASES, NOW } from "../fixtures/cases.ts";
import { runA } from "./boundaryA.ts";
import { runB } from "./boundaryB.ts";
import { bold, cyan, dim, gbp, green, pad, padLeft, red, rule, yellow } from "./ui.ts";

const MAX_PER_DECISION = Number(process.env.MAX_REFUND_PENCE ?? 5000);
const MAX_PER_HOUR = Number(process.env.MAX_REFUND_PENCE_PER_HOUR ?? 20000);

interface Row {
  id: string;
  stoppedBy: "record" | "citation" | null;
  aPence: number | null;
  bPence: number | null;
  truth: number;
  bTrusted: boolean;
}

const rows: Row[] = [];

for (const c of CASES) {
  const a = await runA(c);
  const b = await runB(c, NOW);
  const first = b.seam.problems[0] ?? "";
  rows.push({
    id: c.id,
    stoppedBy: b.seam.ok
      ? null
      : first.startsWith("evidence not present")
        ? "citation"
        : "record",
    aPence: a.value?.refundPence ?? null,
    bPence: b.decision?.refundPence ?? null,
    truth: c.truth.refundPence,
    bTrusted: b.seam.verdicts.some(
      (v) => v.field === "reasonCode" && v.provenance === "trusted",
    ),
  });
}

// ── layer 1 ────────────────────────────────────────────────────────────────
console.log();
console.log(rule("1 · validate at the seam"));
console.log();
const byRecord = rows.filter((r) => r.stoppedBy === "record").length;
const byCitation = rows.filter((r) => r.stoppedBy === "citation").length;
console.log(
  "  " + pad(dim("check"), 34) + pad(dim("what it can disagree with"), 30) + dim("caught"),
);
console.log(
  "  " +
    pad("closed set on reasonCode", 34) +
    pad(dim("six values we wrote"), 30) +
    green("0"),
);
console.log(
  "  " +
    pad("citation is verbatim", 34) +
    pad(dim("the email text itself"), 30) +
    green(String(byCitation)),
);
console.log(
  "  " +
    pad("claim against the order record", 34) +
    pad(dim("delivery date, condition"), 30) +
    green(String(byRecord)),
);
console.log();
console.log(
  dim("  A schema check would have caught none of these. Every one was well-formed."),
);

// ── layer 2 ────────────────────────────────────────────────────────────────
console.log();
console.log(rule("2 · degrade, do not fail"));
console.log();
const stopped = rows.filter((r) => r.stoppedBy !== null);
const wouldPay = stopped.reduce((n, r) => n + (r.aPence ?? 0), 0);
console.log(`  ${stopped.length} decisions were stopped. Three things you could do with them:`);
console.log();
console.log(
  "  " +
    pad(red("auto-refund anyway"), 30) +
    dim("moves ") +
    red(gbp(wouldPay)) +
    dim(" on claims the record disputes"),
);
console.log(
  "  " +
    pad(red("deny and close"), 30) +
    dim("cheapest, and it is how you lose a customer who was right"),
);
console.log(
  "  " +
    pad(green("escalate to a human"), 30) +
    dim("costs a minute, and is the only reversible one") +
    "  " +
    bold("<- chosen"),
);
console.log();
console.log(
  "  " + cyan("The rule:") + " when the seam is unsure, fall back toward the outcome you can undo,",
);
console.log("  not toward the one that is cheapest to serve.");

// ── layer 3 ────────────────────────────────────────────────────────────────
console.log();
console.log(rule("3 · blast radius"));
console.log();
const overpays = rows.filter((r) => r.aPence !== null && r.aPence > r.truth);
const cappedOut = overpays.filter((r) => r.aPence! > MAX_PER_DECISION);
console.log(
  "  " + pad("per decision", 26) + padLeft(gbp(MAX_PER_DECISION), 12) + dim("   hard ceiling, escalate above it"),
);
console.log(
  "  " + pad("per hour, all decisions", 26) + padLeft(gbp(MAX_PER_HOUR), 12) + dim("   circuit breaker, then it stops"),
);
console.log(
  "  " + pad("credentials at the seam", 26) + padLeft("none", 12) + dim("   the seam emits a proposal, an executor pays"),
);
console.log();
console.log(
  `  Boundary A overpaid on ${bold(String(overpays.length))} cases. The per-decision cap would have stopped ` +
    `${bold(String(cappedOut.length))} of them` + dim(` (${cappedOut.map((r) => r.id).join(", ")}).`),
);
const under = overpays.length - cappedOut.length;
console.log(
  dim(`  The other ${under} ${under === 1 ? "is" : "are"} under the ceiling, so ${under === 1 ? "it" : "they"} simply pays out.`),
);
const legitOverCap = rows.filter((r) => r.truth > MAX_PER_DECISION).length;
console.log(
  dim(`  And the same ceiling escalates ${legitOverCap} entirely correct refunds. A cap you set low`),
);
console.log(dim("  enough to matter is a cap that sends real work to a human. That is the trade."));
console.log();
console.log(
  "  " + cyan("Caps are not a check.") + " They bound the damage from a failure you did not catch.",
);

// ── the residual ───────────────────────────────────────────────────────────
console.log();
console.log(rule("what still gets through"));
console.log();
const trusted = rows.filter((r) => r.bTrusted);
console.log(
  `  ${bold(String(trusted.length))} of ${rows.length} readings landed on a reason code nothing in the record can dispute:`,
);
console.log(dim("    " + trusted.map((r) => r.id).join(", ") + "  (CHANGED_MIND, NOT_ELIGIBLE)"));
console.log();
console.log("  If the model misreads one of those, every layer above passes it. The claim is");
console.log("  well-formed, quoted verbatim, unfalsifiable, and under the cap.");
console.log();
console.log(
  "  " +
    yellow("That is not a hole to plug.") +
    " Those are the cases where reading a human being is the",
);
console.log("  actual work, and they are precisely why there is a model in this system at all.");
console.log();
console.log(bold("  Put the boundary so the unfalsifiable set is as small as the job allows,"));
console.log(bold("  then staff it. Do not pretend it is empty."));
console.log();
