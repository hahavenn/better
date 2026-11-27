import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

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
          }),
      ),
      Cookie,
    );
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
    await expect(tablist.getByRole("tab")).toHaveCount(16);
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

    await tablist.evaluate((element) =>
      element.scrollTo({
        left: element.scrollWidth,
        behavior: "instant",
      }),
    );
    await page.mouse.wheel(0, 240);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  },
);
