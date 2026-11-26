import process from "node:process";

import type { MemorySample } from "./assessGrowth.js";

/**
 * Collect server memory through the isolated test-only preload.
 *
 * @return Post-GC server heap and external buffer usage
 */
export default async function (): Promise<MemorySample> {
  const response = await fetch(
    `http://127.0.0.1:${process.env["BETTER_MEMORY_PROBE_PORT"]}/metrics`,
  );
  if (!response.ok) {
    throw new Error(`Memory probe failed: ${response.status}`);
  }
  const result = (await response.json()) as {
    memory: NodeJS.MemoryUsage;
  };
  return {
    heap: result.memory.heapUsed,
    external: result.memory.external,
    nodes: 0,
    listeners: 0,
    documents: 0,
  };
}
