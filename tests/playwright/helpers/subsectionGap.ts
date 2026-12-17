import { expect, type Locator } from "@playwright/test";

import { DESKTOP_BREAKPOINT } from "./settings.js";

/**
 * Verify the shared sidebar subsection spacing through actual browser geometry.
 *
 * @param first - Earlier subsection with a stable feature locator
 * @param next - Following subsection with a stable feature locator
 * @param divider - Whether a default two-pixel divider separates the sections
 * @return Completion after the responsive spacing assertion
 */
export default async function (first: Locator, next: Locator, divider = false) {
  const [before, after] = await Promise.all([
    first.boundingBox(),
    next.boundingBox(),
  ]);
  if (!(before && after)) {
    throw new Error("Subsections must be rendered");
  }
  const gap =
    (first.page().viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT ? 32 : 28;
  expect(after.y - before.y - before.height).toBeCloseTo(
    divider ? gap * 2 + 2 : gap,
    0,
  );
}
