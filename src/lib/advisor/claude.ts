import "server-only";
import { REPORT_JSON_SCHEMA, looksLikeReport, type ReportContent } from "./schema";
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

export async function generateReport(system: string, prompt: string): Promise<Generated> {
  if (fakeMode()) return { content: fakeReport(), inputTokens: 0, outputTokens: 0, model: "fake" };
  const r = await call(
    {
      max_tokens: 32000,
      system,
      messages: [{ role: "user", content: prompt }],
      output_config: { format: { type: "json_schema", schema: REPORT_JSON_SCHEMA } },
    },
    8 * 60_000,
  );
  if (r.stop_reason === "max_tokens") throw new Error("The report was cut off (max_tokens).");
  if (r.stop_reason === "refusal") throw new Error("Claude declined to write this report (refusal).");
  let parsed: unknown;
  try {
    parsed = JSON.parse(textOf(r));
  } catch {
    throw new Error("The report was not valid JSON.");
  }
  if (!looksLikeReport(parsed)) throw new Error("The report did not have the expected sections.");
  return { content: parsed, inputTokens: r.usage?.input_tokens ?? 0, outputTokens: r.usage?.output_tokens ?? 0, model: advisorModel() };
}

export async function answerQuestion(system: string, prompt: string): Promise<string> {
  if (fakeMode()) return "1. Start with the simplest step today.\n2. Keep written records of every agreement.\n3. Ask the platform's lawyer before signing.";
  const r = await call({ max_tokens: 2500, system, messages: [{ role: "user", content: prompt }] }, 2 * 60_000);
  const text = textOf(r).trim();
  if (!text) throw new Error("Empty answer.");
  return text;
}
