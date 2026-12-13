"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

export function ComparePicker({
  runs,
  a,
  b,
}: {
  runs: { id: string; name: string }[];
  a?: string;
  b?: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [left, setLeft] = useState(a ?? runs[0]?.id ?? "");
  const [right, setRight] = useState(b ?? runs[1]?.id ?? runs[0]?.id ?? "");

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="block text-[11px] font-bold text-mute">
        {t("compare_run_a")}
        <select
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          className="mt-1 block min-w-[220px] rounded-[4px] border border-line bg-card px-3 py-2 text-[12px] font-bold text-ink"
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </label>
      <label className="block text-[11px] font-bold text-mute">
        {t("compare_run_b")}
        <select
          value={right}
          onChange={(e) => setRight(e.target.value)}
          className="mt-1 block min-w-[220px] rounded-[4px] border border-line bg-card px-3 py-2 text-[12px] font-bold text-ink"
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={!left || !right || left === right}
        onClick={() => router.push(`/runs/compare?a=${encodeURIComponent(left)}&b=${encodeURIComponent(right)}`)}
        className="btn-press rounded-[4px] bg-ink px-4 py-2.5 text-[12.5px] font-semibold text-washi hover:bg-shell-2 disabled:cursor-not-allowed disabled:bg-faint disabled:text-white"
      >
        {t("compare_cta")}
      </button>
    </div>
  );
}
