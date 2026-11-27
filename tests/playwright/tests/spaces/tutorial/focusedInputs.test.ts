import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("centers the tutorial after input focus and keeps it in a reduced visible viewport", {
  tag: [
    "@spaces",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    themePalette: "blue",
    animationsDisabled: true,
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Scrollable tutorial",
    description: "x\n".repeat(90),
  });
  await Promise.all(
    Array.from(
      {
        length: 50,
      },
      (_, index) =>
        NotesHelper.createOne(spaceId, Cookie, {
          name: `Existing note ${index + 1}`,
        }),
    ),
  );
  await page.goto("/en");
  await page
    .getByRole("button", {
      name: "Space actions",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Start tutorial",
      exact: true,
    })
    .click();
  const first = page.getByRole("dialog", {
    name: "Add a note",
    exact: true,
  });
  await expect(first).toBeVisible();
  const palette = await colors(page, {
    border: "--plt-blue-border-focus",
  });
  await expect(first).toHaveCSS("border-top-color", palette.border);
  await first
    .getByRole("button", {
      name: "Next",
      exact: true,
    })
    .click();
  const tutorial = page.getByRole("dialog", {
    name: "New note form",
    exact: true,
  });
  const input = page.getByLabel("New note name", {
    exact: true,
  });
  await expect(input).toBeFocused();
  await expect(tutorial).toBeInViewport({
    ratio: 1,
  });
  await expect
    .poll(() =>
      tutorial.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - innerHeight / 2);
      }),
    )
    .toBeLessThan(3);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);

  // Simulate the panned visible area above a keyboard without changing layout.
  await page.evaluate(() => {
    const viewport = visualViewport;
    if (!viewport) {
      throw new Error("Visual viewport unavailable");
    }
    Object.defineProperties(viewport, {
      height: {
        configurable: true,
        value: 440,
      },
      offsetTop: {
        configurable: true,
        value: 80,
      },
    });
    viewport.dispatchEvent(new Event("resize"));
    document.activeElement?.dispatchEvent(
      new FocusEvent("focusin", {
        bubbles: true,
      }),
    );
  });
  await expect
    .poll(() =>
      tutorial.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - 300);
      }),
    )
    .toBeLessThan(3);
  const rect = await tutorial.boundingBox();
  expect(rect?.y).toBeGreaterThanOrEqual(80);
  expect((rect?.y ?? 0) + (rect?.height ?? 0)).toBeLessThanOrEqual(520);
  await expect(input).toBeFocused();
  await input.fill("Tutorial retained focus");

  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  const stoppedAt = await page.evaluate(() => scrollY);
  // A new viewport size must not restart centering after a deliberate wheel.
  await page.evaluate(() => {
    Object.defineProperty(visualViewport, "height", {
      configurable: true,
      value: 420,
    });
    visualViewport?.dispatchEvent(new Event("resize"));
  });
  await expect(tutorial).toHaveCSS("max-height", "396px");
  expect(await page.evaluate(() => scrollY)).toBe(stoppedAt);
  await expect(input).toBeFocused();
  await tutorial
    .getByRole("button", {
      name: "Close",
      exact: true,
    })
    .click();
  await expect(tutorial).toHaveCount(0);
  await expect(page.locator('[data-tutorial-active="true"]')).toHaveCount(0);
});
