/**
 * Live model adapters (OpenAI-compatible HTTP and Ollama).
 * Used only when RunConfig.mode === "endpoint" and the profile has an endpoint.
 */
import type { BenchmarkSample, InferenceMetrics, ModelProfile, TaskDefinition } from "./types";
import { estimateTokens, clamp } from "./random";
import { buildPromptMessages } from "./prompts";

export type Generation = { output: string } & InferenceMetrics;

interface ChatChoice {
  message?: { content?: string };
  text?: string;
}

interface ChatResponse {
  choices?: ChatChoice[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  // Ollama /api/generate shape
  response?: string;
  prompt_eval_count?: number;
  eval_count?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url: string, init: RequestInit, attempts = 3): Promise<ChatResponse> {
  let last = "unknown";
  for (let i = 0; i < attempts; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 60_000);
      const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
      clearTimeout(timer);
      if (!res.ok) {
        last = `HTTP ${res.status}`;
        if (res.status === 429 || res.status >= 500) {
          await sleep(400 * 2 ** i);
          continue;
        }
        throw new Error(last);
      }
      return (await res.json()) as ChatResponse;
    } catch (e) {
      last = e instanceof Error ? e.message : String(e);
      if (i < attempts - 1) await sleep(400 * 2 ** i);
    }
  }
  throw new Error(last);
}

function extractText(json: ChatResponse): string {
  const fromChoice = json.choices?.[0]?.message?.content ?? json.choices?.[0]?.text;
  if (fromChoice && fromChoice.trim()) return fromChoice.trim();
  if (json.response?.trim()) return json.response.trim();
  return "";
}

/** Call an OpenAI-compatible chat/completions endpoint or an Ollama generate URL. */
export async function callEndpoint(
  model: ModelProfile,
  task: TaskDefinition,
  sample: BenchmarkSample,
): Promise<Generation> {
  if (!model.endpoint) {
    throw new Error(`Model ${model.id} has no endpoint`);
  }
  const apiKey = model.apiKeyEnv ? process.env[model.apiKeyEnv] : undefined;
  if (model.apiKeyEnv && !apiKey) {
    throw new Error(`${model.apiKeyEnv} is not set`);
  }

  const started = Date.now();
  const messages = buildPromptMessages(task, sample);
  const isOllama = /(?:localhost|127\.0\.0\.1):\d+|\/api\/generate/.test(model.endpoint);

  let json: ChatResponse;
  if (isOllama && model.endpoint.includes("/api/generate")) {
    json = await fetchJson(model.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: model.id,
        prompt: messages.map((m) => `${m.role}: ${m.content}`).join("\n"),
        stream: false,
        options: { temperature: 0 },
      }),
    });
  } else {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    json = await fetchJson(model.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: model.type === "api" ? model.id : model.name,
        messages,
        temperature: 0,
        max_tokens: 1024,
      }),
    });
  }

  const output = extractText(json);
  if (!output) throw new Error(`Empty response from ${model.id}`);

  const inputTokens = json.usage?.prompt_tokens ?? json.prompt_eval_count ?? estimateTokens(sample.input) + 64;
  const outputTokens = json.usage?.completion_tokens ?? json.eval_count ?? estimateTokens(output);
  const latencyMs = Math.max(1, Date.now() - started);
  const costUsd =
    model.type === "api"
      ? (inputTokens * model.costInputPer1M + outputTokens * model.costOutputPer1M) / 1_000_000
      : 0;

  return {
    output,
    latencyMs,
    inputTokens,
    outputTokens,
    costUsd: clamp(costUsd, 0, 10),
    vramGB: model.vramGB,
  };
}
