import { describe, expect, it } from "vitest";

import assessGrowth, {
  type MemorySample,
} from "~~/tests/memory/helpers/assessGrowth.js";

const BASE: MemorySample = {
  heap: 20 * 1024 * 1024,
  nodes: 1000,
  listeners: 200,
  documents: 2,
  external: 1000,
};

describe("memory growth assessment", () => {
  it("accepts bounded post-warmup engine bookkeeping", () => {
    expect(
      assessGrowth([
        BASE,
        {
          ...BASE,
          heap: BASE.heap + 100_000,
        },
        BASE,
      ]).violations,
    ).toEqual([]);
  });
  it("rejects detached DOM, listeners and growing heap even when the final batch is flat", () => {
    const leaked = {
      ...BASE,
      heap: BASE.heap + 6_000_000,
      nodes: 2000,
      listeners: 400,
    };
    expect(
      assessGrowth([
        BASE,
        leaked,
        leaked,
      ]).violations,
    ).toHaveLength(3);
  });
  it("rejects extra documents and retained buffers independently of heap", () => {
    expect(
      assessGrowth([
        BASE,
        {
          ...BASE,
          documents: 3,
          external: 4_000_000,
        },
        BASE,
      ]).violations,
    ).toHaveLength(2);
  });
  it("refuses missing measurements and invalid diagnostic values", () => {
    expect(() =>
      assessGrowth([
        BASE,
        BASE,
      ]),
    ).toThrow("baseline and two batches");
    expect(() =>
      assessGrowth([
        BASE,
        BASE,
        {
          ...BASE,
          heap: Number.NaN,
        },
      ]),
    ).toThrow("Invalid memory sample");
  });
});
