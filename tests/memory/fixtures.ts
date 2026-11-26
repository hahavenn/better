import { expect } from "@playwright/test";

import assessGrowth, { type MemorySample } from "./helpers/assessGrowth.js";
import repeat from "./helpers/repeat.js";
import settle from "./helpers/settle.js";

import { test as base } from "../playwright/fixtures/test.js";

type MemoryCheck = (
  cycle: () => Promise<void>,
  sample?: () => Promise<MemorySample>,
) => Promise<void>;

const test = base.extend<{
  checkMemory: MemoryCheck;
}>({
  checkMemory: async ({ page, context }, use, testInfo) => {
    await context.addInitScript(() => {
      const active = new Set<string>();
      const create = URL.createObjectURL.bind(URL);
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.createObjectURL = (source) => {
        const url = create(source);
        active.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        active.delete(url);
        revoke(url);
      };
      Object.defineProperty(globalThis, "__betterMemoryObjectUrls", {
        value: () => active.size,
      });
    });
    const cdp = await context.newCDPSession(page);
    const errors: string[] = [];
    const onError = (error: Error) => errors.push(error.message);
    page.on("pageerror", onError);
    const measure = async () => {
      // Diagnostic checkpoints need quiescence: a still-running request may
      // legitimately retain its outgoing component until its result settles.
      await page.waitForLoadState("networkidle");
      await settle(page);
      await cdp.send("Runtime.discardConsoleEntries");
      await cdp.send("HeapProfiler.collectGarbage");
      await cdp.send("HeapProfiler.collectGarbage");
      // A frame boundary lets deferred DOM/listener cleanup finish before the
      // final collection; do not sample transient native release between GCs.
      await settle(page);
      await cdp.send("HeapProfiler.collectGarbage");
      const heap = await cdp.send("Runtime.getHeapUsage");
      const dom = await cdp.send("Memory.getDOMCounters");
      return {
        heap: heap.usedSize,
        nodes: dom.nodes,
        listeners: dom.jsEventListeners,
        documents: dom.documents,
        external: heap.backingStorageSize ?? 0,
        // Blink's allocator counter includes bounded internal caches and varies
        // independently of retained application objects. Keep it diagnostic.
        embedder: heap.embedderHeapUsedSize ?? 0,
      };
    };
    try {
      await use(async (cycle, sample = measure) => {
        const origin = await page.evaluate(() => performance.timeOrigin);
        await repeat(10, cycle);
        const samples = [
          await sample(),
        ];
        await repeat(2, async () => {
          await repeat(20, cycle);
          samples.push(await sample());
          expect(
            await page.evaluate(() => performance.timeOrigin),
            "Memory scenarios must retain one document",
          ).toBe(origin);
        });
        const assessment = assessGrowth(samples);
        await testInfo.attach("memory", {
          body: JSON.stringify(
            {
              samples,
              ...assessment,
            },
            null,
            2,
          ),
          contentType: "application/json",
        });
        expect(errors).toEqual([]);
        expect(assessment.violations).toEqual([]);
      });
    } finally {
      page.off("pageerror", onError);
      await cdp.detach();
    }
  },
});

export { test };
