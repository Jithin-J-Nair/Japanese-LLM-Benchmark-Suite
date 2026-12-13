/**
 * Benchmark orchestrator.
 *
 * Sandbox mode (default): deterministic simulateOutput — pure, reproducible.
 * Endpoint mode: live OpenAI-compatible / Ollama adapters when the profile
 * has an endpoint; models without one still use the sandbox generator.
 */
import type { Dataset, ModelProfile, RunConfig, SampleResult } from "./types";
import { getModel } from "./models";
import { getTask } from "./tasks";
import { datasetForTask } from "./datasets";
import { simulateOutput } from "./simulator";
import { evaluateOutput } from "./scoring";
import { callEndpoint } from "./adapters";
import { blendEvaluations, judgeOutput } from "./judge";
import { clamp } from "./random";

function resolveModel(modelId: string, extra: ModelProfile[]): ModelProfile {
  const model = getModel(modelId) ?? extra.find((m) => m.id === modelId);
  if (!model) throw new Error(`Unknown model: ${modelId}`);
  return model;
}

export async function runBenchmark(
  config: RunConfig,
  extraModels: ModelProfile[] = [],
  extraDatasets: Dataset[] = [],
): Promise<SampleResult[]> {
  const results: SampleResult[] = [];
  const judgeWeight = clamp(config.judgeWeight ?? 0, 0, 1);

  for (const taskId of config.taskIds) {
    const task = getTask(taskId);
    if (!task) throw new Error(`Unknown task: ${taskId}`);
    const dataset = datasetForTask(taskId, config.datasetIds[taskId], extraDatasets);
    for (const sample of dataset.samples) {
      for (const modelId of config.modelIds) {
        const model = resolveModel(modelId, extraModels);
        let gen: Awaited<ReturnType<typeof simulateOutput>>;
        if (config.mode === "endpoint" && model.endpoint) {
          try {
            gen = await callEndpoint(model, task, sample);
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            gen = {
              output: "",
              latencyMs: 0,
              inputTokens: 0,
              outputTokens: 0,
              costUsd: 0,
              vramGB: model.vramGB,
            };
            const evaln = {
              score: 0,
              subscores: task.rubric.map((r) => ({
                metric: r.metric,
                metricJa: r.metricJa,
                weight: r.weight,
                score: 0,
              })),
              notes: [`endpoint_error: ${msg}`],
            };
            results.push({
              modelId: model.id,
              modelName: model.name,
              taskId: task.id,
              sampleId: sample.id,
              input: sample.input,
              output: gen.output,
              score: evaln.score,
              subscores: evaln.subscores,
              notes: evaln.notes,
              latencyMs: gen.latencyMs,
              inputTokens: gen.inputTokens,
              outputTokens: gen.outputTokens,
              costUsd: gen.costUsd,
              vramGB: gen.vramGB,
            });
            continue;
          }
        } else {
          gen = simulateOutput(model, task, sample, config.seed);
        }

        let evaln = evaluateOutput(task.id, sample, gen.output);
        if (judgeWeight > 0 && gen.output) {
          const judged = await judgeOutput(task, sample, gen.output);
          if (judged) evaln = blendEvaluations(evaln, judged.score, judgeWeight);
        }

        results.push({
          modelId: model.id,
          modelName: model.name,
          taskId: task.id,
          sampleId: sample.id,
          input: sample.input,
          output: gen.output,
          score: evaln.score,
          subscores: evaln.subscores,
          notes: evaln.notes,
          latencyMs: gen.latencyMs,
          inputTokens: gen.inputTokens,
          outputTokens: gen.outputTokens,
          costUsd: gen.costUsd,
          vramGB: gen.vramGB,
        });
      }
    }
  }
  return results;
}

export function validateConfig(
  config: Partial<RunConfig>,
  extraModels: ModelProfile[] = [],
  extraDatasets: Dataset[] = [],
): RunConfig {
  if (!config.modelIds?.length) throw new Error("モデルが選択されていません");
  if (!config.taskIds?.length) throw new Error("タスクが選択されていません");
  for (const id of config.modelIds) {
    resolveModel(id, extraModels);
  }
  for (const id of config.taskIds) {
    if (!getTask(id)) throw new Error(`Unknown task: ${id}`);
  }
  const datasetIds: Record<string, string> = { ...(config.datasetIds ?? {}) };
  for (const taskId of config.taskIds) {
    datasetIds[taskId] = datasetForTask(taskId, datasetIds[taskId], extraDatasets).id;
  }
  const mode = config.mode === "endpoint" ? "endpoint" : "sandbox";
  const judgeWeight = clamp(Number(config.judgeWeight ?? 0) || 0, 0, 1);
  return {
    modelIds: config.modelIds,
    taskIds: config.taskIds,
    datasetIds,
    seed: config.seed ?? "jp-bench-v1",
    mode,
    judgeWeight,
  };
}
