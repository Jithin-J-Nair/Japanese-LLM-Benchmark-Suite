import Link from "next/link";
import { listRuns, getRun, resolveProfilesForResults } from "@/lib/server/queries";
import { aggregateOverall } from "@/lib/bench/aggregate";
import { TASKS } from "@/lib/bench/tasks";
import { Badge, Card, PageHeader, ScoreBar, scoreColor } from "@/components/ui";
import { T, TaskName } from "@/components/localized";
import { ComparePicker } from "@/components/compare-picker";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const runs = await listRuns();
  const runA = a ? await getRun(a) : null;
  const runB = b ? await getRun(b) : null;

  const profilesA = runA ? await resolveProfilesForResults(runA.results) : [];
  const profilesB = runB ? await resolveProfilesForResults(runB.results) : [];
  const overallA = runA ? aggregateOverall(runA.results, profilesA) : [];
  const overallB = runB ? aggregateOverall(runB.results, profilesB) : [];

  const modelIds = [...new Set([...overallA.map((m) => m.modelId), ...overallB.map((m) => m.modelId)])];
  const nameById = new Map<string, string>();
  for (const m of [...overallA, ...overallB]) nameById.set(m.modelId, m.modelName);

  return (
    <div>
      <PageHeader
        en="Compare"
        title={<T k="compare_title" />}
        description={<T k="compare_desc" />}
        actions={
          <Link
            href="/runs"
            className="btn-press inline-flex items-center rounded-[6px] border border-line bg-card px-4 py-2.5 text-[12.5px] font-bold text-ink2 hover:border-accent hover:text-accent"
          >
            ← Runs
          </Link>
        }
      />

      <Card className="mb-5 p-5">
        <ComparePicker runs={runs.map((r) => ({ id: r.id, name: r.name }))} a={a} b={b} />
      </Card>

      {!runA || !runB ? (
        <Card className="p-8 text-center text-[13px] text-mute">
          <T k="compare_pick" />
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-[12px]">
            <Badge tone="navy">
              <T k="compare_run_a" />: {runA.name}
            </Badge>
            <Badge tone="forest">
              <T k="compare_run_b" />: {runB.name}
            </Badge>
          </div>

          <Card className="overflow-x-auto p-5">
            <table className="w-full min-w-[720px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[10.5px] font-bold text-mute uppercase">
                  <th className="pb-2 pr-3">Model</th>
                  <th className="pb-2 pr-3">A avg</th>
                  <th className="pb-2 pr-3">B avg</th>
                  <th className="pb-2 pr-3">Δ</th>
                  {TASKS.map((t) => (
                    <th key={t.id} className="pb-2 pr-3">
                      <TaskName task={t.id} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modelIds.map((id) => {
                  const ma = overallA.find((m) => m.modelId === id);
                  const mb = overallB.find((m) => m.modelId === id);
                  const sa = ma?.avgScore ?? null;
                  const sb = mb?.avgScore ?? null;
                  const delta = sa != null && sb != null ? Math.round((sb - sa) * 10) / 10 : null;
                  return (
                    <tr key={id} className="border-b border-line/60 last:border-0">
                      <td className="py-2.5 pr-3 font-bold text-ink">{nameById.get(id) ?? id}</td>
                      <td className="py-2.5 pr-3">
                        {sa != null ? (
                          <span className="inline-flex items-center gap-2">
                            <ScoreBar value={sa} color={scoreColor(sa)} width={56} />
                            <span className="num font-black" style={{ color: scoreColor(sa) }}>{sa}</span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {sb != null ? (
                          <span className="inline-flex items-center gap-2">
                            <ScoreBar value={sb} color={scoreColor(sb)} width={56} />
                            <span className="num font-black" style={{ color: scoreColor(sb) }}>{sb}</span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="num py-2.5 pr-3 font-bold text-ink2">
                        {delta == null ? "—" : delta > 0 ? `+${delta}` : delta}
                      </td>
                      {TASKS.map((t) => {
                        const ta = ma?.taskScores[t.id];
                        const tb = mb?.taskScores[t.id];
                        return (
                          <td key={t.id} className="num py-2.5 pr-3 text-ink2">
                            {ta ?? "—"} / {tb ?? "—"}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
