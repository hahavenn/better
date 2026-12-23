import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import create from "~~/tests/playwright/helpers/passwords/create.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("creates a protected entry and clears secrets until Enter unlocks it", {
  tag: [
    "@space/passwords",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
    acknowledgedSpaceTutorials: [
      "passwords",
    ],
  });
  const master = "Master fixture phrase";
  const action = (name: string) =>
    page.locator(`[data-action-log="passwords.${name}"]:visible`).first();
  await create(page, master);
  await action("add").click();
  await page
    .getByPlaceholder("Login", {
      exact: true,
    })
    .fill("Example.Login");
  await page
    .getByPlaceholder("Password", {
      exact: true,
    })
    .fill("Synthetic fixture");
  await action("save").click();
  const search = page.getByPlaceholder("Search login and description");
  await expect(search).toBeEnabled();
  await search.fill("synthetic");
  await expect(page.getByText("No matches")).toBeVisible();
  await search.fill("exa mple+login");
  await expect(
    page.getByText("Example.Login", {
      exact: true,
    }),
  ).toBeVisible();
  await action("lock.toggle").click();
  await expect(search).toBeDisabled();
  await expect(
    page.getByText("Example.Login", {
      exact: true,
    }),
  ).toHaveCount(0);
  const prompt = page.getByLabel("Enter master password");
  await prompt.fill("Wrong fixture phrase");
  await prompt.press("Enter");
  await expect(prompt).toBeEnabled();
  await expect(search).toBeDisabled();
  await prompt.fill(master);
  await prompt.press("Enter");
  await expect(search).toBeEnabled();
  await expect(search).toHaveValue("");
  await expect(
    page.getByText("Example.Login", {
      exact: true,
    }),
  ).toBeVisible();
  if (await action("details").isVisible()) {
    await action("details").click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
  await action("reveal").click();
  await expect(
    page.getByText("Synthetic fixture", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(prompt).toBeVisible();
  await expect(
    page.getByText("Synthetic fixture", {
      exact: true,
    }),
  ).toHaveCount(0);
});
