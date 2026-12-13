/**
 * Prompt builders for live endpoint mode and optional LLM judge.
 */
import type { BenchmarkSample, TaskDefinition } from "./types";

export function buildPromptMessages(
  task: TaskDefinition,
  sample: BenchmarkSample,
): { role: "system" | "user"; content: string }[] {
  const system = [
    "あなたは日本語ビジネス文書の専門家です。指示に厳密に従い、指定された形式のみ出力してください。",
    `タスク: ${task.nameJa} — ${task.descriptionJa}`,
  ].join("\n");

  let user = sample.input;
  if (task.id === "summarization" && task.targetLength) {
    user = `次の文章を約${task.targetLength}字で要約してください。\n\n${sample.input}`;
  } else if (task.id === "translation") {
    const dir = sample.meta?.direction === "en2ja" ? "英語から日本語" : "日本語から英語";
    const gloss = sample.meta?.glossary ? `\n用語集: ${sample.meta.glossary}` : "";
    user = `次の文を${dir}に翻訳してください。${gloss}\n\n${sample.input}`;
  } else if (task.id === "keigo_rewrite") {
    user = `次の文をビジネスで使える適切な敬語に書き換えてください。\n\n${sample.input}`;
  } else if (task.id === "email_correction") {
    user = `次のビジネスメール下書きを、宛名・挨拶・本文・結び・署名が整った正式なメールに補正してください。\n\n${sample.input}`;
  } else if (task.id === "ocr_cleanup") {
    user = `次のOCRノイズ付きテキストを清書してください（句読点・空白・半角カナを正規化）。\n\n${sample.input}`;
  }

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export function buildJudgePrompt(
  task: TaskDefinition,
  sample: BenchmarkSample,
  output: string,
): { role: "system" | "user"; content: string }[] {
  const rubric = task.rubric
    .map((r) => `- ${r.metricJa} (${Math.round(r.weight * 100)}%): ${r.descriptionJa}`)
    .join("\n");
  return [
    {
      role: "system",
      content:
        "あなたは採点者です。0から100の整数スコアだけを1行目に出し、2行目以降に短い日本語の理由を書いてください。JSONは不要です。",
    },
    {
      role: "user",
      content: [
        `タスク: ${task.nameJa}`,
        `ルーブリック:\n${rubric}`,
        `入力:\n${sample.input}`,
        sample.reference ? `参照:\n${sample.reference}` : null,
        `出力:\n${output}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
  ];
}
