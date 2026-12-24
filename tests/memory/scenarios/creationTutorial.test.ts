import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "../fixtures.js";

test("releases the creation tutorial on repeated dialog closure", {
  tag: [
    "@spaces",
    "@settings",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
  });
  await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Tutorial memory",
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await checkMemory(async () => {
    await page
      .getByRole("button", {
        name: "Create space",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: "How do I create a space?",
      })
      .click();
    const tutorial = page.getByRole("dialog", {
      name: "What is a space?",
    });
    await expect(tutorial).toBeVisible();
    await tutorial
      .getByRole("button", {
        name: "Next",
      })
      .click();
    await expect(
      page.getByRole("dialog", {
        name: "Name and description",
      }),
    ).toBeVisible();
    await page.locator('[data-action-log="space.create.close"]').click();
    await expect(
      page.getByRole("heading", {
        name: "Tutorial memory",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator('[data-tutorial-active="true"]')).toHaveCount(0);
  });
});
