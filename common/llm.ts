/**
 * The one place this repo touches a vendor.
 *
 * Everything downstream depends on THESE two functions, never on a provider
 * SDK. That is the same seam the course uses, and it is the smaller cousin of
 * the argument this lesson makes: a boundary is only real if there is exactly
 * one file on it.
 *
 * Two modes, and replay is the default on purpose:
 *
 *   LLM_MODE=replay   read fixtures/recordings/<boundary>.<caseId>.json
 *                     No network, no key, no account. This is what runs live
 *                     in the room, and it is what CI runs.
 *
 *   LLM_MODE=live     POST to the OpenAI chat completions API with
 *                     OPENAI_API_KEY. Uses global fetch, so this repo still
 *                     has zero runtime dependencies.
 *
 * There is no SDK import. `fetch` is built into Node 22, the request body is
 * six fields, and a dependency you do not have cannot break on stage.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const RECORDINGS = join(HERE, "..", "fixtures", "recordings");

export type Mode = "replay" | "live";

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export function mode(): Mode {
  return process.env.LLM_MODE === "live" ? "live" : "replay";
}

/** Free-form text completion. Present so the seam is the whole vendor API. */
export async function complete(
  messages: Message[],
  opts: { temperature?: number; model?: string } = {},
): Promise<string> {
  return callLive(messages, opts, undefined);
}

/**
 * A completion the caller intends to parse as JSON.
 *
 * `key` names the recording. It is the only argument replay mode reads, which
 * is the point: on stage nothing depends on a network, and the code path the
 * room watches is the same code path a key would take.
 *
 * This returns `unknown` deliberately. Parsing JSON is not validation, and the
 * whole lesson is about who checks what. Validation happens at the seam, in
 * src/seam.ts, where the record is available to check the claim against.
 */
export async function extractJson(
  key: string,
  messages: Message[],
  opts: { temperature?: number; model?: string } = {},
): Promise<unknown> {
  if (mode() === "replay") {
    const path = join(RECORDINGS, `${key}.json`);
    let raw: string;
    try {
      raw = await readFile(path, "utf8");
    } catch {
      throw new Error(
        `No recording for "${key}". Expected ${path}. ` +
          `Run \`npm run record\` with LLM_MODE=live and an OPENAI_API_KEY to create it.`,
      );
    }
    const rec = JSON.parse(raw) as Recording;
    return rec.output;
  }
  const text = await callLive(messages, opts, { type: "json_object" });
  return JSON.parse(text);
}

export interface Recording {
  key: string;
  model: string;
  /** "synthetic" or an ISO timestamp from `npm run record`. */
  recordedAt: string;
  output: unknown;
}

async function callLive(
  messages: Message[],
  opts: { temperature?: number; model?: string },
  responseFormat: { type: "json_object" } | undefined,
): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "LLM_MODE=live needs OPENAI_API_KEY. Unset LLM_MODE to replay the recordings instead.",
    );
  }
  const base = process.env.LLM_BASE_URL ?? "https://api.openai.com/v1";
  const model = opts.model ?? process.env.LLM_MODEL ?? "gpt-6-luna";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: opts.temperature ?? 0,
      // These models only accept a custom temperature with reasoning off.
      ...(/gpt-(6-luna|5\.4-mini)$/.test(model) ? { reasoning_effort: "none" } : {}),
      messages,
      ...(responseFormat ? { response_format: responseFormat } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 400)}`);
  }
  const body = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return body.choices?.[0]?.message?.content ?? "";
}
