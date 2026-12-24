import { expect } from "@playwright/test";

import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_ROUTE_REGEX = /\/en\/?\?space=[\da-f-]+$/;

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

  const open = page.getByRole("button", {
    name: "You currently have no active spaces Create your first space",
  });
  await open.click();
  const dialog = page.getByRole("dialog", {
    name: "Create your space",
  });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", {
      name: "Cancel",
    })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(
    (url) => url.pathname === "/en" && !url.searchParams.has("space"),
  );
  await open.click();
  await expect(dialog).toBeVisible();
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

  const viewport = page.viewportSize();
  if (!viewport) {
    throw new Error("Expected a fixed viewport");
  }
  if (viewport.width < 768) {
    await expect(dialog).toHaveCSS("height", `${viewport.height}px`);
    await expect(dialog).toHaveCSS("width", `${viewport.width}px`);
  } else {
    const height = 480;
    await page.setViewportSize({
      width: viewport.width,
      height,
    });
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return box ? Math.min(box.y, height - box.y - box.height) : 0;
      })
      .toBeGreaterThanOrEqual(16);
    await page.setViewportSize(viewport);
  }

  await dialog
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
