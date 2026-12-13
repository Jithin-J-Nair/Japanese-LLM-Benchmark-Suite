import { describe, expect, it } from "vitest";
import { evaluateOutput } from "./scoring";
import { blendEvaluations, parseJudgeReply } from "./judge";
import { parseDatasetPayload } from "./datasets";

describe("evaluateOutput", () => {
  it("scores polite keigo higher than casual residue", () => {
    const sample = { id: "k1", input: "明日の会議、行けないんだよね。" };
    const good = evaluateOutput(
      "keigo_rewrite",
      sample,
      "明日の会議には出席できかねます。資料は後ほどお送りいたします。",
    );
    const bad = evaluateOutput("keigo_rewrite", sample, "明日の会議、行けないんだよね。");
    expect(good.score).toBeGreaterThan(bad.score);
    expect(good.notes.length).toBeGreaterThan(0);
  });

  it("rewards email structure markers", () => {
    const sample = { id: "e1", input: "田中さん\n見積もり送っといて\n山田" };
    const structured = evaluateOutput(
      "email_correction",
      sample,
      "田中様\n\nお世話になっております。お見積もりをお送りいたします。\n何卒よろしくお願いいたします。\n\n営業部 山田",
    );
    const rough = evaluateOutput("email_correction", sample, sample.input);
    expect(structured.score).toBeGreaterThan(rough.score);
  });

  it("scores OCR cleanup against reference similarity", () => {
    const sample = {
      id: "o1",
      input: "ｼｽﾃﾑ ﾒﾝﾃ の お知ら せ",
      reference: "システムメンテのお知らせ。",
    };
    const clean = evaluateOutput("ocr_cleanup", sample, "システムメンテのお知らせ。");
    const dirty = evaluateOutput("ocr_cleanup", sample, sample.input);
    expect(clean.score).toBeGreaterThan(dirty.score);
  });
});

describe("judge helpers", () => {
  it("parses a judge reply score line", () => {
    expect(parseJudgeReply("82\n丁寧さは十分です")).toEqual({
      score: 82,
      reason: "丁寧さは十分です",
    });
  });

  it("blends heuristic and judge by weight", () => {
    const heuristic = {
      score: 50,
      subscores: [],
      notes: ["h"],
    };
    const blended = blendEvaluations(heuristic, 100, 0.4);
    expect(blended.score).toBe(70);
    expect(blended.notes.some((n) => n.startsWith("judge:"))).toBe(true);
  });
});

describe("parseDatasetPayload", () => {
  it("accepts a minimal valid dataset", () => {
    const ds = parseDatasetPayload({
      id: "keigo_custom_v1",
      taskId: "keigo_rewrite",
      samples: [{ id: "1", input: "ありがとう" }],
    });
    expect(ds.taskId).toBe("keigo_rewrite");
    expect(ds.samples).toHaveLength(1);
  });

  it("rejects unknown task ids", () => {
    expect(() =>
      parseDatasetPayload({ id: "x", taskId: "nope", samples: [{ input: "a" }] }),
    ).toThrow(/unknown taskId/);
  });
});
