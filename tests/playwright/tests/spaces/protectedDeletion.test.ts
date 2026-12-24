import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("requires the current password to delete a protected space", {
  tag: "@spaces",
}, async ({ authenticated }) => {
  const { Cookie, page, password } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();

  await page.getByLabel("Name").fill("Protected space");
  await page
    .getByRole("combobox", {
      name: "Type",
    })
    .click();
  await page
    .getByRole("option", {
      name: "Notes",
    })
    .click();
  await page
    .getByRole("checkbox", {
      name: "Deletion protection (password required to delete)",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Create",
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "Protected space",
    }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await expect(
    page.getByRole("checkbox", {
      name: "Deletion protection (password required to delete)",
    }),
  ).toBeChecked();
  await page.keyboard.press("Escape");

  const headerDelete = page.getByRole("button", {
    name: "Delete space Protected space",
  });
  await expect(headerDelete).toHaveCount(
    (page.viewportSize()?.width ?? 0) < 768 ? 0 : 1,
  );
  await page.locator('[data-action-log="space.menu.toggle"]').click();
  await page
    .getByRole("button", {
      name: "Delete space",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("alertdialog", {
    name: "Delete space",
  });
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.locator('[data-action-log="space.menu.toggle"]'),
  ).toBeFocused();
  await page.locator('[data-action-log="space.menu.toggle"]').click();
  await page
    .getByRole("button", {
      name: "Delete space",
      exact: true,
    })
    .click();
  const passwordInput = dialog.getByLabel("Current password");
  await passwordInput.fill("incorrect-password");
  await dialog
    .getByRole("button", {
      exact: true,
      name: "Delete",
    })
    .click();

  await expect(
    dialog.getByText("The current password is incorrect"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Protected space",
    }),
  ).toBeVisible();

  await passwordInput.fill(password);
  await dialog
    .getByRole("button", {
      exact: true,
      name: "Delete",
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "Protected space",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("You currently have no active spaces"),
  ).toBeVisible();
});
