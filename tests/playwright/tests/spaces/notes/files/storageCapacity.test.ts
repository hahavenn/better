import { expect } from "@playwright/test";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("pauses a refused upload with administrator guidance and continues the retained original after recovery", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Storage capacity",
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Retained original",
  });
  const capacity = new Set([
    "exhausted",
  ]);
  let reservations = 0;
  await page.route("**/api/notes/uploads", async (route) => {
    if (route.request().method() === "POST") {
      reservations++;
      if (capacity.has("exhausted")) {
        await route.fulfill({
          status: 507,
          contentType: "application/json",
          body: JSON.stringify({
            statusCode: 507,
            statusMessage: STORAGE_MESSAGES.QUOTA,
          }),
        });
        return;
      }
    }
    await route.continue();
  });
  await page.goto("/en");
  const note = page
    .getByRole("heading", {
      name: "Retained original",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Add note item",
      exact: true,
    })
    .click();
  await note.locator('input[type="file"]').setInputFiles({
    name: "retained.bin",
    mimeType: "application/octet-stream",
    buffer: Buffer.from([
      1,
      2,
      3,
      4,
    ]),
  });
  const panel = page.getByRole("complementary", {
    name: "Uploads",
    exact: true,
  });
  await expect(
    panel.getByText("Paused", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    panel.getByText(
      "The file storage quota is exhausted. Contact the administrator, then resume the upload.",
      {
        exact: true,
      },
    ),
  ).toBeVisible();
  expect(reservations).toBe(1);
  capacity.clear();
  await panel
    .getByRole("button", {
      name: "Resume",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("link", {
      name: "retained.bin",
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    panel.getByText("Uploads · 0", {
      exact: true,
    }),
  ).toBeVisible();
  expect(reservations).toBe(2);
});
