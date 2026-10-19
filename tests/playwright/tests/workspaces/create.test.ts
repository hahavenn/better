import { expect } from "@playwright/test";

import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const CREATE_ROUTE_REGEX = /\/en\/create$/;
const HOME_ROUTE_REGEX = /\/en\/?$/;

test("shows the empty state and creates a persistent notes workspace", async ({
  authenticated,
}) => {
  const { page } = authenticated;
  await page.goto("/en");

  await expect(
    page.getByText("You currently have no active workspaces"),
  ).toBeVisible();
  await capture(page, "empty-workspace.png");

  await page
    .getByRole("link", {
      name: "Create",
    })
    .click();
  await expect(page).toHaveURL(CREATE_ROUTE_REGEX);
  await expect(
    page.getByRole("link", {
      name: "Back",
    }),
  ).toHaveCount(0);
  await page.getByLabel("Name").fill("Playwright workspace");
  await page.getByLabel("Description").fill("Stable workspace description");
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
  await capture(page, "workspace-creation-form.png");

  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Playwright workspace",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("You currently have no active workspaces"),
  ).toHaveCount(0);
  await capture(page, "created-empty-workspace.png");

  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Playwright workspace",
    }),
  ).toBeVisible();
});
