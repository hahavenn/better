import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import {
  openSettingsDropdown,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("synchronizes successfully saved colors between open tabs without reloading", {
  tag: "@settings",
}, async ({ authenticated, context }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
    themePalette: "blue",
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const other = await context.newPage();
  try {
    await other.goto("/en/settings/application");
    await waitForNuxtHydration(other);
    const documentMarker = await other.evaluate(() => performance.timeOrigin);
    await openSettingsDropdown(
      page.getByRole("button", {
        name: "Choose theme color: Blue",
        exact: true,
      }),
    );
    await page
      .getByRole("dialog", {
        name: "Theme color",
        exact: true,
      })
      .getByRole("button", {
        name: "Forest",
        exact: true,
      })
      .click();
    const secondPreview = other.getByRole("button", {
      name: "Choose theme color: Forest",
      exact: true,
    });
    await expect(secondPreview).toBeVisible();
    const expected = await colors(other, {
      fill: "--plt-forest-bg-default",
    });
    await expect(secondPreview).toHaveCSS("background-color", expected.fill);
    expect(await other.evaluate(() => performance.timeOrigin)).toBe(
      documentMarker,
    );
    await openSettingsDropdown(secondPreview);
    await other
      .getByRole("dialog", {
        name: "Theme color",
        exact: true,
      })
      .getByRole("button", {
        name: "Neutral",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Choose theme color: Neutral",
        exact: true,
      }),
    ).toBeVisible();

    await page.route("**/api/users/me/settings", async (route) => {
      if (route.request().method() !== "PATCH") {
        return route.continue();
      }
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          statusCode: 500,
          message: "Failed",
        }),
      });
    });
    await openSettingsDropdown(
      page.getByRole("button", {
        name: "Choose theme color: Neutral",
        exact: true,
      }),
    );
    await page
      .getByRole("dialog", {
        name: "Theme color",
        exact: true,
      })
      .getByRole("button", {
        name: "Red",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Choose theme color: Neutral",
        exact: true,
      }),
    ).toBeFocused();
    await expect(
      page.getByRole("dialog", {
        name: "Theme color",
        exact: true,
      }),
    ).toBeHidden();
    await expect(
      other.getByRole("button", {
        name: "Choose theme color: Neutral",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      (await (await other.request.get("/api/users/me/settings")).json())
        .themePalette,
    ).toBe("neutral");
  } finally {
    await other.close();
  }
});
