import { expect } from "@playwright/test";

import create from "~~/tests/helpers/spaces/passwords/__createOne.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("reviews a CSV and restores a protected backup without changing search", {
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
  await create(Cookie, user.id);
  await page.addInitScript(() => {
    Reflect.deleteProperty(globalThis, "showSaveFilePicker");
  });
  await page.goto("/en");
  const open = async (mode: "import" | "export") => {
    await page.locator('[data-action-log="space.menu.toggle"]').click();
    await page.locator(`[data-action-log="passwords.${mode}.open"]`).click();
  };
  const file = page.locator("input[type=file]");
  const review = page.locator('[data-action-log="passwords.import.confirm"]');
  await open("import");
  await file.setInputFiles({
    name: "fixture.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      'login,password,description\r\nExample,Synthetic,"Line 1\nLine 2"',
    ),
  });
  await review.click();
  await page
    .getByRole("button", {
      name: "Import (1)",
    })
    .click();
  await expect(
    page.getByText("Example", {
      exact: true,
    }),
  ).toBeVisible();
  const search = page.getByPlaceholder("Search login and description");
  await search.fill("line2");
  await open("export");
  const password = page.getByLabel("File password", {
    exact: true,
  });
  await password.fill("Backup fixture");
  await page
    .getByLabel("Repeat file password", {
      exact: true,
    })
    .fill("Backup fixture");
  const pending = page.waitForEvent("download");
  await page.locator('[data-action-log="passwords.export.confirm"]').click();
  const download = await pending;
  expect(download.suggestedFilename().endsWith(".passwords.better")).toBe(true);
  await expect(search).toHaveValue("line2");
  await open("import");
  await file.setInputFiles(await download.path());
  await password.fill("Backup fixture");
  await review.click();
  await expect(page.getByText("Skipped duplicates 1")).toBeVisible();
  await page.locator('[data-action-log="passwords.import.skip"]').click();
  await review.click();
  await page
    .getByRole("button", {
      name: "Import (1)",
    })
    .click();
  await expect(search).toHaveValue("line2");
  await expect(
    page.getByText("Example", {
      exact: true,
    }),
  ).toHaveCount(2);
});
