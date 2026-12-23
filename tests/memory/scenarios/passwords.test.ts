import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import create from "~~/tests/playwright/helpers/passwords/create.js";

import { test } from "../fixtures.js";

test("releases the password worker and search state across unlock cycles", {
  tag: [
    "@space/passwords",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
    acknowledgedSpaceTutorials: [
      "passwords",
    ],
  });
  const master = "Memory fixture";
  await create(page, master);
  const lock = page.locator('[data-action-log="passwords.lock.toggle"]');
  const prompt = page.getByLabel("Enter master password");
  const search = page.getByPlaceholder("Search login and description");
  await lock.click();
  await expect(prompt).toBeVisible();
  await checkMemory(async () => {
    await prompt.fill(master);
    await prompt.press("Enter");
    await expect(search).toBeEnabled();
    await expect(search).toHaveValue("");
    await search.fill("Transient query");
    await lock.click();
    await expect(prompt).toBeVisible();
    await expect.poll(() => page.workers().length).toBe(0);
  });
});
