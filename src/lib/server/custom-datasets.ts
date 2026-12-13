/**
 * Persistence for user-imported datasets.
 */
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customDatasets } from "@/db/schema";
import type { BenchmarkSample, Dataset, TaskId } from "@/lib/bench/types";
import { parseDatasetPayload } from "@/lib/bench/datasets";

function rowToDataset(row: typeof customDatasets.$inferSelect): Dataset {
  return {
    id: row.id,
    name: row.name,
    nameJa: row.nameJa,
    description: row.description,
    descriptionJa: row.descriptionJa,
    taskId: row.taskId as TaskId,
    samples: row.samples as BenchmarkSample[],
  };
}

export async function listCustomDatasets(): Promise<Dataset[]> {
  try {
    const rows = await db.select().from(customDatasets).orderBy(asc(customDatasets.id));
    return rows.map(rowToDataset);
  } catch {
    return [];
  }
}

export async function upsertCustomDataset(raw: unknown): Promise<Dataset> {
  const dataset = parseDatasetPayload(raw);
  const now = new Date();
  await db
    .insert(customDatasets)
    .values({
      id: dataset.id,
      taskId: dataset.taskId,
      name: dataset.name,
      nameJa: dataset.nameJa,
      description: dataset.description,
      descriptionJa: dataset.descriptionJa,
      samples: dataset.samples,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: customDatasets.id,
      set: {
        taskId: dataset.taskId,
        name: dataset.name,
        nameJa: dataset.nameJa,
        description: dataset.description,
        descriptionJa: dataset.descriptionJa,
        samples: dataset.samples,
        updatedAt: now,
      },
    });
  return dataset;
}

export async function getCustomDataset(id: string): Promise<Dataset | null> {
  const [row] = await db.select().from(customDatasets).where(eq(customDatasets.id, id)).limit(1);
  return row ? rowToDataset(row) : null;
}
