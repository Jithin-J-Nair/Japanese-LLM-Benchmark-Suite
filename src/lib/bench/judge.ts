/**
 * Optional secondary LLM judge. Disabled unless judgeWeight > 0 and a judge
 * endpoint + key are configured via env (JUDGE_ENDPOINT / JUDGE_API_KEY /
 * OPENAI_API_KEY).
 */
import type { Evaluation, TaskDefinition, BenchmarkSample } from "./types";
import { clamp, round } from "./random";
import { buildJudgePrompt } from "./prompts";

function judgeEndpoint(): string | null {
  return process.env.JUDGE_ENDPOINT ?? process.env.OPENAI_JUDGE_ENDPOINT ?? "https://api.openai.com/v1/chat/completions";
}

function judgeKey(): string | null {
  return process.env.JUDGE_API_KEY ?? process.env.OPENAI_API_KEY ?? null;
}

function judgeModel(): string {
  return process.env.JUDGE_MODEL ?? "gpt-4o-mini";
}

export function parseJudgeReply(text: string): { score: number; reason: string } | null {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return null;
  const m = /(\d{1,3})/.exec(lines[0]);
  if (!m) return null;
  const score = clamp(Number(m[1]), 0, 100);
  return { score, reason: lines.slice(1).join(" ").slice(0, 200) || "judge" };
}

export function blendEvaluations(heuristic: Evaluation, judgeScore: number, weight: number): Evaluation {
  const w = clamp(weight, 0, 1);
  const score = round(heuristic.score * (1 - w) + judgeScore * w);
  return {
    score,
    subscores: heuristic.subscores,
    notes: [...heuristic.notes, `judge: ${judgeScore} (weight ${w})`],
  };
}

/** Returns null when judge is unavailable or fails (caller keeps heuristic). */
export async function judgeOutput(
  task: TaskDefinition,
  sample: BenchmarkSample,
  output: string,
): Promise<{ score: number; reason: string } | null> {
  const key = judgeKey();
  const endpoint = judgeEndpoint();
  if (!key || !endpoint) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45_000);
    const res = await fetch(endpoint, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: judgeModel(),
        messages: buildJudgePrompt(task, sample, output),
        temperature: 0,
        max_tokens: 256,
      }),
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content ?? "";
    return parseJudgeReply(text);
  } catch {
    return null;
  }
}
