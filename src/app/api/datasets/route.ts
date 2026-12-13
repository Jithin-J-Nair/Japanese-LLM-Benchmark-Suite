import { DATASETS } from "@/lib/bench/datasets";
import { listCustomDatasets, upsertCustomDataset } from "@/lib/server/custom-datasets";
import { requireWriteAccess } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const custom = await listCustomDatasets();
  return Response.json({ datasets: [...DATASETS, ...custom], builtin: DATASETS.length, custom: custom.length });
}

/** Import a Dataset-shaped JSON body. Protected when BENCH_API_KEY is set. */
export async function POST(req: Request) {
  const denied = requireWriteAccess(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const dataset = await upsertCustomDataset(body);
    return Response.json({ ok: true, dataset: { id: dataset.id, taskId: dataset.taskId, samples: dataset.samples.length } });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
