import type { Page } from "@playwright/test";

/**
 * Count live object URLs without retaining their blobs in the test harness.
 *
 * @param page - Instrumented persistent application document
 * @return URLs created but not yet revoked
 */
export default function (page: Page) {
  return page.evaluate(() => {
    const count: unknown = Reflect.get(globalThis, "__betterMemoryObjectUrls");
    if (typeof count !== "function") {
      throw new Error("Object URL instrumentation is missing");
    }
    return count() as number;
  });
}
