/**
 * `npm run record`, replace the synthetic recordings with real model output.
 *
 * The recordings in git are hand-written to a declared error profile, and
 * fixtures/synthesize.ts says so at the top. This script is how you stop taking
 * my word for any of it: point it at a model, spend a few pence, and re-run
 * `npm run compare` against whatever that model actually said.
 *
 *   LLM_MODE=live OPENAI_API_KEY=sk-... npm run record
 *
 * The counts will move. The row that will not move is "checkable by the
 * receiving code", because that is a property of the two schemas and not of
 * anybody's model.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CASES } from "../fixtures/cases.ts";
import { promptA } from "./boundaryA.ts";
import { promptB } from "./boundaryB.ts";
import { mode } from "../common/llm.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "recordings");

if (mode() !== "live") {
  console.error(
    "record needs LLM_MODE=live and an OPENAI_API_KEY. Nothing was written.\n" +
      "This is deliberate: it is the one command in the repo that costs money.",
  );
  process.exit(2);
}

const model = process.env.LLM_MODEL ?? "gpt-4o-mini";
await mkdir(OUT, { recursive: true });

// Imported lazily so the offline path never loads the live client at all.
const { extractJson } = await import("../common/llm.ts");

for (const c of CASES) {
  for (const [tag, messages] of [
    ["A", promptA(c)],
    ["B", promptB(c)],
  ] as const) {
    const key = `${tag}.${c.id}`;
    const output = await extractJson(key, messages, { temperature: 0 });
    await writeFile(
      join(OUT, `${key}.json`),
      JSON.stringify({ key, model, recordedAt: new Date().toISOString(), output }, null, 2) + "\n",
    );
    console.log(`recorded ${key}`);
  }
}
console.log(`\n${CASES.length * 2} recordings written from ${model}. Now run: npm run compare`);
