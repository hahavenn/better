export type MemorySample = {
  heap: number;
  nodes: number;
  listeners: number;
  documents: number;
  external: number;
};

/**
 * Compare post-warmup checkpoints against a bounded retained-memory budget.
 *
 * @description
 * Every checkpoint must represent the same logical state. Check the largest
 * retained increase, not just the last pair, so a growing first batch cannot
 * disappear behind a temporarily flat final batch. Budgets tolerate bounded
 * engine bookkeeping while rejecting the reproduced transition regression.
 *
 * @param samples - Baseline and at least two subsequent post-GC checkpoints
 * @return Per-metric growth and exceeded budgets
 */
export default function (samples: MemorySample[]) {
  const first = samples[0];
  if (!first || samples.length < 3) {
    throw new Error("Memory assessment requires a baseline and two batches");
  }
  const limits: MemorySample = {
    heap: Math.max(2 * 1024 * 1024, first.heap * 0.05),
    nodes: 32,
    listeners: 8,
    documents: 0,
    external: 2 * 1024 * 1024,
  };
  const growth = {
    ...limits,
  };
  const violations: string[] = [];
  for (const key of Object.keys(limits) as (keyof MemorySample)[]) {
    if (
      samples.some((sample) => !Number.isFinite(sample[key]) || sample[key] < 0)
    ) {
      throw new Error(`Invalid memory sample: ${key}`);
    }
    growth[key] =
      Math.max(...samples.map((sample) => sample[key])) - first[key];
    if (growth[key] > limits[key]) {
      violations.push(
        `${key}: retained growth ${growth[key]} exceeds ${limits[key]}`,
      );
    }
  }
  return {
    growth,
    limits,
    violations,
  };
}
