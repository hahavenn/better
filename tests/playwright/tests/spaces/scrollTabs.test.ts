import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "scrolls overflowing space tabs with both wheel axes and releases the page at the edge",
  {
    tag: "@spaces",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceTutorials: [
        "notes",
      ],
    });
    await SpacesHelper.create(
      Array.from(
        {
          length: 16,
        },
        (_, index) =>
          SpacesHelper.notes.createBaseData(user.id, {
            name: `Scrollable space ${index + 1}`,
            description: "x\n".repeat(90),
            createdAt: new Date(
              Date.UTC(2026, 10, 27, 0, 0, 0, index),
            ).toISOString(),
            updatedAt: new Date(
              Date.UTC(2026, 10, 27, 0, 0, 0, index),
            ).toISOString(),
          }),
      ),
      Cookie,
    );
    await page.emulateMedia({
      reducedMotion: "no-preference",
    });
    await page.goto("/en");

    if (testInfo.project.name.startsWith("mobile")) {
      await expect(
        page.getByRole("combobox", {
          name: "Spaces",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("tablist", {
          name: "Spaces",
        }),
      ).toHaveCount(0);
      return;
    }

    const tablist = page.getByRole("tablist", {
      name: "Spaces",
    });
    const leftArrow = page.getByRole("button", {
      name: "Scroll spaces left",
      exact: true,
    });
    const rightArrow = page.getByRole("button", {
      name: "Scroll spaces right",
      exact: true,
    });
    await expect(tablist.getByRole("tab")).toHaveCount(16);
    await expect(tablist).toHaveCSS("scrollbar-width", "none");
    await expect
      .poll(() =>
        tablist.evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        ),
      )
      .toBeGreaterThan(0);
    const selected = await tablist
      .getByRole("tab", {
        selected: true,
      })
      .getAttribute("id");
    await tablist.evaluate((element) =>
      element.scrollTo({
        left: 0,
        behavior: "instant",
      }),
    );
    await expect(leftArrow).toHaveCount(0);
    await expect(rightArrow).toBeVisible();
    await rightArrow.hover();
    await page.mouse.wheel(60, 0);
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(60);
    await page.keyboard.down("Shift");
    await page.mouse.wheel(0, 60);
    await page.keyboard.up("Shift");
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(120);
    await page.mouse.wheel(0, 60);
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(180);
    await tablist.evaluate((element) =>
      element.scrollTo({
        left: 0,
        behavior: "instant",
      }),
    );
    await expect(leftArrow).toHaveCount(0);
    const step = await tablist.evaluate((element) => element.scrollWidth / 16);
    const positionAfterClick = await rightArrow.evaluate((button) => {
      if (!(button instanceof HTMLButtonElement)) {
        throw new TypeError("Expected a scroll button");
      }
      button.click();
      return document.getElementById(button.getAttribute("aria-controls") ?? "")
        ?.scrollLeft;
    });
    expect(positionAfterClick).toBe(0);
    await expect
      .poll(async () =>
        Math.abs(
          (await tablist.evaluate((element) => element.scrollLeft)) - step,
        ),
      )
      .toBeLessThanOrEqual(1);
    await expect(leftArrow).toBeVisible();
    await expect(rightArrow).toBeFocused();
    await leftArrow.press("Enter");
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(0);
    await expect(leftArrow).toHaveCount(0);
    await expect(rightArrow).toBeFocused();
    await page.emulateMedia({
      reducedMotion: "reduce",
    });
    // Media-query change events are delivered at the next rendering update.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    const reducedMotionPosition = await rightArrow.evaluate((button) => {
      if (!(button instanceof HTMLButtonElement)) {
        throw new TypeError("Expected a scroll button");
      }
      button.click();
      return document.getElementById(button.getAttribute("aria-controls") ?? "")
        ?.scrollLeft;
    });
    expect(Math.abs((reducedMotionPosition ?? -1) - step)).toBeLessThanOrEqual(
      1,
    );
    await tablist.evaluate((element) =>
      element.scrollTo({
        left: 0,
        behavior: "instant",
      }),
    );
    await page.emulateMedia({
      reducedMotion: "no-preference",
    });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    await tablist.hover();
    await page.mouse.wheel(0, 240);
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(240);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.mouse.wheel(0, -120);
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBe(120);
    await page.mouse.wheel(240, 0);
    await expect
      .poll(() => tablist.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(120);
    await expect(
      tablist.getByRole("tab", {
        selected: true,
      }),
    ).toHaveAttribute("id", selected ?? "");

    const viewport = page.viewportSize();
    if (!viewport) {
      throw new Error("Expected a configured viewport");
    }
    const allFitWidth = await tablist.evaluate(
      (element) => element.scrollWidth + 400,
    );
    await page.setViewportSize({
      width: allFitWidth,
      height: viewport.height,
    });
    await expect(leftArrow).toHaveCount(0);
    await expect(rightArrow).toHaveCount(0);
    await page.setViewportSize(viewport);
    await expect(rightArrow).toBeVisible();
    await tablist.evaluate((element) =>
      element.scrollTo({
        left: (element.scrollWidth - element.clientWidth) / 2,
        behavior: "instant",
      }),
    );
    await expect(leftArrow).toBeVisible();
    await expect(rightArrow).toBeVisible();
    await page.mouse.move(0, 0);
    await rightArrow.blur();
    await capture(page, "scrollable-space-tabs.png", {
      fullPage: false,
    });

    await tablist.evaluate((element) =>
      element.scrollTo({
        left:
          element.scrollWidth - element.clientWidth - element.scrollWidth / 32,
        behavior: "instant",
      }),
    );
    await rightArrow.click();
    await expect
      .poll(() =>
        tablist.evaluate((element) =>
          Math.abs(
            element.scrollWidth - element.clientWidth - element.scrollLeft,
          ),
        ),
      )
      .toBeLessThanOrEqual(1);
    await expect(rightArrow).toHaveCount(0);
    await expect(leftArrow).toBeFocused();
    await tablist.hover();
    await page.mouse.wheel(0, 240);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  },
);
