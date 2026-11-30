import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("persists automatic upload expansion and keeps manual controls available", {
  tag: [
    "@settings",
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Upload preferences",
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Panel behavior",
  });
  const checkbox = page.getByRole("checkbox", {
    name: "Automatically expand the uploads panel when files are added or after a file finishes uploading",
    exact: true,
  });
  await page.goto("/en/settings/application#uploads");
  await waitForNuxtHydration(page);
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
  const disabledSave = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/users/me/settings") &&
      response.request().method() === "PATCH",
  );
  await checkbox.click();
  expect((await disabledSave).status()).toBe(200);
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(checkbox).toHaveAttribute("aria-checked", "false");

  let finish = Promise.withResolvers<void>();
  let finishRequested = false;
  await page.route("**/api/notes/uploads/*/finish", async (route) => {
    finishRequested = true;
    await finish.promise;
    await route.continue();
  });
  try {
    await page.goto("/en");
    await waitForNuxtHydration(page);
    const note = page
      .getByRole("heading", {
        name: "Panel behavior",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await note
      .getByRole("button", {
        name: "Add note item",
        exact: true,
      })
      .click();
    const picker = note.getByLabel("Add files", {
      exact: true,
    });
    await picker.setInputFiles({
      name: "quiet.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Quiet upload"),
    });
    const panel = page.getByRole("complementary", {
      name: "Uploads",
      exact: true,
    });
    const collapse = panel.getByRole("button", {
      name: "Collapse uploads",
      exact: true,
    });
    await expect.poll(() => finishRequested).toBe(true);
    await expect(collapse).toHaveCount(0);
    await expect(
      panel.getByRole("button", {
        name: "Uploads · 1",
        exact: true,
      }),
    ).toBeVisible();
    const quietPublished = page.waitForResponse(
      "**/api/notes/uploads/*/finish",
    );
    finish.resolve();
    expect((await quietPublished).status()).toBe(200);
    await expect(
      panel.getByRole("button", {
        name: "Uploads · 0",
        exact: true,
      }),
    ).toBeVisible();
    await expect(collapse).toHaveCount(0);
    await panel
      .getByRole("button", {
        name: "Uploads · 0",
        exact: true,
      })
      .click();
    await expect(
      panel.getByText("Complete", {
        exact: true,
      }),
    ).toBeVisible();
    await collapse.click();
    await expect(collapse).toHaveCount(0);

    await page.goto("/en/settings/application#uploads");
    await waitForNuxtHydration(page);
    const enabledSave = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/users/me/settings") &&
        response.request().method() === "PATCH",
    );
    await checkbox.click();
    expect((await enabledSave).status()).toBe(200);
    await expect(checkbox).toHaveAttribute("aria-checked", "true");
    finish = Promise.withResolvers<void>();
    finishRequested = false;
    await page.goto("/en");
    await waitForNuxtHydration(page);
    await note
      .getByRole("button", {
        name: "Add note item",
        exact: true,
      })
      .click();
    await picker.setInputFiles({
      name: "announced.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Announced upload"),
    });
    await expect.poll(() => finishRequested).toBe(true);
    await expect(collapse).toBeVisible();
    await collapse.click();
    await expect(collapse).toHaveCount(0);
    const focusTarget = page.getByRole("button", {
      name: "Space actions",
      exact: true,
    });
    await focusTarget.focus();
    const currentUrl = page.url();
    const announcedPublished = page.waitForResponse(
      "**/api/notes/uploads/*/finish",
    );
    finish.resolve();
    expect((await announcedPublished).status()).toBe(200);
    await expect(collapse).toBeVisible();
    await expect(
      panel.getByText("Complete", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(focusTarget).toBeFocused();
    expect(page.url()).toBe(currentUrl);
  } finally {
    finish.resolve();
    await page.unroute("**/api/notes/uploads/*/finish");
  }
});
