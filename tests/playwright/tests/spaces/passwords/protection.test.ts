import { expect } from "@playwright/test";

import create from "~~/tests/helpers/spaces/passwords/__createOne.js";
import open from "~~/tests/helpers/spaces/values/passwords/__open.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("rotates a populated space, locks another tab and removes protection", {
  tag: [
    "@space/passwords",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "passwords",
    ],
  });
  const id = await create(Cookie, user.id);
  const vault = await open(Cookie, id);
  await vault.send("create", {
    ...vault.operation(),
    fields: {
      login: "Existing",
      password: "Fixture",
      description: "",
    },
  });

  await page.goto("/en");
  const other = await page.context().newPage();
  await other.goto(page.url());
  await expect(
    other.getByText("Existing", {
      exact: true,
    }),
  ).toBeVisible();

  const master = "Fixture master";
  const settings = async () => {
    await page.locator('[data-action-log="space.menu.toggle"]').click();
    await page.locator('[data-action-log="passwords.protection.open"]').click();
  };
  const confirm = page.locator('[data-action-log="passwords.dialog.confirm"]');
  await settings();
  await page
    .getByLabel("New master password", {
      exact: true,
    })
    .fill(master);
  await page
    .getByLabel("Repeat new master password", {
      exact: true,
    })
    .fill(master);
  await confirm.click();
  await expect(other.getByLabel("Enter master password")).toBeVisible();
  await expect(
    other.getByText("Existing", {
      exact: true,
    }),
  ).toHaveCount(0);
  await other.close();

  const prompt = page.getByLabel("Enter master password");
  await prompt.fill(master);
  await prompt.press("Enter");
  await expect(
    page.getByText("Existing", {
      exact: true,
    }),
  ).toBeVisible();
  await settings();
  await page.getByLabel("Current master password").fill(master);
  await page.locator('[data-action-log="passwords.master.remove"]').click();
  await confirm.click();
  await expect(
    page.locator('[data-action-log="passwords.lock.toggle"]'),
  ).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("Existing", {
      exact: true,
    }),
  ).toBeVisible();
});
