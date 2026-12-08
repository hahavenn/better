import { expect } from "@playwright/test";

import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const CREATE_ROUTE_REGEX = /\/en\/create$/;
const HOME_ROUTE_REGEX = /\/en\/?$/;

test("shows the empty state and creates a persistent notes space", {
  tag: [
    "@space/notes",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en");

  await expect(
    page.getByText("You currently have no active spaces"),
  ).toBeVisible();
  await capture(page, "empty-space.png");

  await page
    .getByRole("link", {
      name: "You currently have no active spaces Create your first space",
    })
    .click();
  await expect(page).toHaveURL(CREATE_ROUTE_REGEX);
  const backLink = page.getByRole("link", {
    name: "Back",
  });
  await expect(backLink).toBeVisible();
  const backgroundColor = await backLink.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  await backLink.hover();
  await expect(backLink).toHaveCSS("background-color", backgroundColor);
  await backLink.click();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  await page
    .getByRole("link", {
      name: "You currently have no active spaces Create your first space",
    })
    .click();
  await expect(page).toHaveURL(CREATE_ROUTE_REGEX);
  await page.mouse.move(0, 0);
  await capture(page, "space-creation-empty-form.png");
  await page.getByLabel("Name").fill("Playwright space");
  await page.getByLabel("Description").fill("Stable space description");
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
  await page.mouse.move(0, 0);
  await capture(page, "space-creation-form.png");
  await page
    .getByRole("region", {
      name: "Space creation tutorial offer",
      exact: true,
    })
    .getByRole("button", {
      name: "Not now",
      exact: true,
    })
    .click();

  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Playwright space",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("You currently have no active spaces"),
  ).toHaveCount(0);
  const emptyNoteAction = page.getByRole("button", {
    name: "Nothing here yet Create your first note",
  });
  await expect(emptyNoteAction).toBeVisible();
  await page.mouse.move(0, 0);
  await capture(page, "created-empty-space.png");

  await emptyNoteAction.click();
  const noteNameInput = page.getByLabel("New note name");
  await expect(noteNameInput).toBeVisible();
  await expect(noteNameInput).toBeFocused();

  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Playwright space",
    }),
  ).toBeVisible();
});
