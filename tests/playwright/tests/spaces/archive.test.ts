import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("archives the last pinned space, follows its link and restores it", {
  tag: "@spaces",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    successToastsEnabled: false,
  });
  const id = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Trip",
    description: "Travel plans",
    baseSettings: {
      deleteRequiresPassword: false,
      pinned: true,
    },
  });
  const menu = page.getByRole("button", {
    name: "Space actions",
  });
  const empty = page.getByRole("button", {
    name: "Open archive (1)",
  });
  const selected = (url: URL) => url.searchParams.get("space") === id;
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await menu.click();
  await page
    .getByRole("button", {
      name: "Archive space",
    })
    .click();
  await expect(empty).toBeVisible();
  await expect(page).toHaveURL((url) => !url.searchParams.has("space"));
  await empty.click();
  await expect(page).toHaveURL(selected);
  await page.reload();
  await waitForNuxtHydration(page);
  const exit = page.getByRole("button", {
    name: "Exit archive",
  });
  await expect(exit).toBeVisible();
  await expect(
    page.getByText("Archived", {
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(
    page.locator('[data-action-log="space.create.open"]:visible'),
  ).toHaveCount(0);
  await expect(
    page.getByText("Travel plans", {
      exact: true,
    }),
  ).toBeVisible();
  await page.mouse.move(0, 0);
  await capture(page, "archived.png");
  const title = page.locator('h1[data-action-log="space.name.edit"]');
  await title.click();
  await title.fill("Completed trip");
  await title.press("Enter");
  await expect
    .poll(async () => (await SpacesHelper.getById(Cookie, id)).space.name)
    .toBe("Completed trip");
  await exit.click();
  await empty.click();
  await menu.click();
  await expect(
    page.getByText("Archived on", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.locator('[data-action-log="space.pin.toggle"]'),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Restore space",
    })
    .click();
  await expect(exit).toHaveCount(0);
  await expect(page).toHaveURL(selected);
  await expect(
    page.locator('[data-action-log="space.create.open"]:visible'),
  ).toBeVisible();
  expect((await SpacesHelper.getById(Cookie, id)).space).toMatchObject({
    archivedAt: null,
    name: "Completed trip",
    baseSettings: {
      pinned: true,
    },
  });
});
