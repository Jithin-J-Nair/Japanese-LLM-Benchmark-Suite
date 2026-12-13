import { describe, expect, it } from "vitest";
import { simulateOutput } from "./simulator";
import { MODELS } from "./models";
import { getTask } from "./tasks";
import { DATASETS } from "./datasets";

describe("simulateOutput", () => {
  it("is deterministic for the same seed and inputs", () => {
    const model = MODELS[0];
    const task = getTask("keigo_rewrite")!;
    const sample = DATASETS.find((d) => d.taskId === "keigo_rewrite")!.samples[0];
    const a = simulateOutput(model, task, sample, "seed-a");
    const b = simulateOutput(model, task, sample, "seed-a");
    expect(a.output).toBe(b.output);
    expect(a.latencyMs).toBe(b.latencyMs);
    expect(a.inputTokens).toBe(b.inputTokens);
  });

  it("changes when the seed changes", () => {
    const model = MODELS[0];
    const task = getTask("keigo_rewrite")!;
    const sample = DATASETS.find((d) => d.taskId === "keigo_rewrite")!.samples[0];
    const a = simulateOutput(model, task, sample, "seed-a");
    const b = simulateOutput(model, task, sample, "seed-b");
    // Latency jitter or phrase choice may differ; at least one field should move.
    expect(a.output !== b.output || a.latencyMs !== b.latencyMs).toBe(true);
  });
});
