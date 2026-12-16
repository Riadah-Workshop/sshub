import "server-only";
import { REPORT_PARTS, looksLikeReport, partSchema, type ReportContent, type Section } from "./schema";
import { fakeReport } from "./fake";

// Calls the Claude API (Messages) with fetch; no SDK needed.
//   ANTHROPIC_API_KEY  required in production (Coolify > the app > Environment Variables, runtime only)
//   ADVISOR_MODEL      optional, default claude-sonnet-5-5
//   ADVISOR_FAKE=1     development and tests only: returns a canned report without calling the API
//   ANTHROPIC_BASE_URL optional, for tests against a local stand-in of the API
const api = () => `${(process.env.ANTHROPIC_BASE_URL?.trim() || "https://api.anthropic.com").replace(/\/+$/, "")}/v1/messages`;
const VERSION = "2026-10-21";
export const advisorModel = () => process.env.ADVISOR_MODEL?.trim() || "claude-sonnet-5-5";
const fakeMode = () => process.env.ADVISOR_FAKE === "1" && process.env.NODE_ENV !== "production";

export function advisorConfigured() {
  return fakeMode() || !!process.env.ANTHROPIC_API_KEY?.trim();
}

type Usage = { input_tokens?: number; output_tokens?: number };
type ApiResponse = { content?: { type: string; text?: string }[]; usage?: Usage; stop_reason?: string; error?: { message?: string } };

// Busy or briefly unavailable: worth one more try after a pause.
const RETRY = new Set([429, 500, 502, 503, 504, 529]);

async function call(body: Record<string, unknown>, timeoutMs: number): Promise<ApiResponse> {
  try {
    return await callOnce(body, timeoutMs);
  } catch (e) {
    if (!(e instanceof ApiFailure) || !RETRY.has(e.status)) throw e;
    await new Promise((r) => setTimeout(r, 15_000));
    return callOnce(body, timeoutMs);
  }
}

class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function callOnce(body: Record<string, unknown>, timeoutMs: number): Promise<ApiResponse> {
  const res = await fetch(api(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!.trim(),
      "anthropic-version": VERSION,
    },
    body: JSON.stringify({ model: advisorModel(), ...body }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = (await res.json().catch(() => ({}))) as ApiResponse;
  if (!res.ok) throw new ApiFailure(res.status, `Claude API ${res.status}: ${data.error?.message ?? "no details"}`);
  return data;
}

const textOf = (r: ApiResponse) => (r.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("");

export type Generated = { content: ReportContent; inputTokens: number; outputTokens: number; model: string };

// Pulls the JSON object out of a text answer (used when a part is written without a schema).
function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in the answer.");
  return JSON.parse(t.slice(start, end + 1));
}

const isGrammarError = (e: unknown) => e instanceof ApiFailure && e.status === 400 && /grammar|too complex|compil/i.test(e.message);

async function writePart(system: string, prompt: string, sections: Section[], context: string, usage: { in: number; out: number }) {
  const ask = `${prompt}${context}\n\nSECTIONS: ${sections.join(", ")}\nWrite only these sections of the report now.`;
  let r: ApiResponse;
  let structured = true;
  try {
    r = await call(
      { max_tokens: 16000, system, messages: [{ role: "user", content: ask }], output_config: { format: { type: "json_schema", schema: partSchema(sections) } } },
      8 * 60_000,
    );
  } catch (e) {
    if (!isGrammarError(e)) throw e;
    // Still too large for the grammar: ask for plain JSON and check it here instead.
    structured = false;
    r = await call(
      {
        max_tokens: 16000,
        system,
        messages: [{ role: "user", content: `${ask}\n\nReply with only one JSON object (no Markdown, no other text) that follows this JSON Schema exactly:\n${JSON.stringify(partSchema(sections))}` }],
      },
      8 * 60_000,
    );
  }
  usage.in += r.usage?.input_tokens ?? 0;
  usage.out += r.usage?.output_tokens ?? 0;
  if (r.stop_reason === "max_tokens") throw new Error(`Part ${sections.join("+")} was cut off (max_tokens).`);
  if (r.stop_reason === "refusal") throw new Error("Claude declined to write this report (refusal).");
  let part: Record<string, unknown>;
  try {
    part = (structured ? JSON.parse(textOf(r)) : parseJson(textOf(r))) as Record<string, unknown>;
  } catch {
    throw new Error(`Part ${sections.join("+")} was not valid JSON.`);
  }
  const missing = sections.filter((k) => part[k] === undefined);
  if (missing.length) throw new Error(`Part ${sections.join("+")} is missing: ${missing.join(", ")}.`);
  return part;
}

export async function generateReport(system: string, prompt: string): Promise<Generated> {
  if (fakeMode()) return { content: fakeReport(), inputTokens: 0, outputTokens: 0, model: "fake" };
  const usage = { in: 0, out: 0 };
  const [first, ...rest] = REPORT_PARTS;
  const head = await writePart(system, prompt, first, "", usage);
  const context = `\n\nALREADY WRITTEN (keep everything consistent with this, especially the partnership form and the partner's share):\n${JSON.stringify({ summary: head.summary, partnership: head.partnership })}`;
  const others = await Promise.all(rest.map((sections) => writePart(system, prompt, sections, context, usage)));
  const content = Object.assign({}, head, ...others);
  if (!looksLikeReport(content)) throw new Error("The report did not have the expected sections.");
  return { content, inputTokens: usage.in, outputTokens: usage.out, model: advisorModel() };
}

export async function answerQuestion(system: string, prompt: string): Promise<string> {
  if (fakeMode()) return "1. Start with the simplest step today.\n2. Keep written records of every agreement.\n3. Ask the platform's lawyer before signing.";
  const r = await call({ max_tokens: 2500, system, messages: [{ role: "user", content: prompt }] }, 2 * 60_000);
  const text = textOf(r).trim();
  if (!text) throw new Error("Empty answer.");
  return text;
}
