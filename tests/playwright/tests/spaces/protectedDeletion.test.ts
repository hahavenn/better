import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("requires the current password to delete a protected space", {
  tag: "@spaces",
}, async ({ authenticated }) => {
  const { page, password } = authenticated;
  await page.goto("/en/create");
  await waitForNuxtHydration(page);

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

  await page
    .getByRole("button", {
      name: "Delete space Protected space",
    })
    .click();
  const dialog = page.getByRole("alertdialog", {
    name: "Delete space",
  });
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
