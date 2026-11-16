import { expect } from "@playwright/test";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("draws the container loading outline over its reserved border", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  const container = page
    .getByRole("main")
    .locator("[aria-busy]")
    .filter({
      has: page.getByRole("heading", {
        exact: true,
        level: 2,
        name: "Change username",
      }),
    });
  const geometry = await container.evaluate((element) => {
    element.classList.add("loading_outline");
    const borderWidth = Number.parseFloat(
      getComputedStyle(element).borderTopWidth,
    );
    const outline = getComputedStyle(element, "::after");
    return {
      borderWidth,
      left: Number.parseFloat(outline.left),
      top: Number.parseFloat(outline.top),
    };
  });
  expect(geometry.borderWidth).toBeGreaterThan(0);
  expect(geometry.left).toBe(-geometry.borderWidth);
  expect(geometry.top).toBe(-geometry.borderWidth);
});
