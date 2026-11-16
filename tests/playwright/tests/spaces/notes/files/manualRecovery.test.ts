import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";
import waitForSource from "~~/tests/playwright/helpers/waitForUploadSource.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("preserves manual pause across reload and falls back to reselecting verified source bytes", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await page.addInitScript(() => {
    Math.random = () => 0.25;
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Upload recovery",
    description: null,
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Paused original",
  });
  let held = true;
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/uploads/*/data", async (route) => {
    if (route.request().method() === "PATCH" && held) {
      await gate;
    }
    await route.continue().catch(() => undefined);
  });
  try {
    await page.goto("/en");
    const note = page
      .getByRole("heading", {
        name: "Paused original",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await note
      .getByRole("button", {
        name: "Add note item",
        exact: true,
      })
      .click();
    const reservation = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/notes/uploads") &&
        response.request().method() === "POST",
    );
    const bytes = Buffer.alloc(4096, 17);
    await note.locator('input[type="file"]').setInputFiles({
      name: "original.bin",
      mimeType: "application/octet-stream",
      buffer: bytes,
    });
    const [record] = await (await reservation).json();
    await waitForSource(page, user.id, record.id, bytes.length);
    let panel = page.getByRole("complementary", {
      name: "Uploads",
      exact: true,
    });
    await expect(
      panel.getByText("Uploading", {
        exact: true,
      }),
    ).toBeVisible();
    await panel
      .getByRole("button", {
        name: "Pause",
        exact: true,
      })
      .click();
    await expect(
      panel.getByText("Paused", {
        exact: true,
      }),
    ).toBeVisible();
    held = false;
    release?.();
    await page.reload();
    panel = page.getByRole("complementary", {
      name: "Uploads",
      exact: true,
    });
    await panel
      .getByRole("button", {
        name: "Uploads · 1",
        exact: true,
      })
      .click();
    await expect(
      panel.getByText("Paused", {
        exact: true,
      }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await capture(page, "paused-upload.png");
    await page.evaluate(
      async ({ ownerId, id }) => {
        const root = await navigator.storage.getDirectory();
        const uploads = await root.getDirectoryHandle("better-upload-recovery");
        const account = await uploads.getDirectoryHandle(ownerId);
        const task = await account.getDirectoryHandle(id);
        await task.removeEntry("original");
      },
      {
        ownerId: user.id,
        id: record.id,
      },
    );
    await page.reload();
    panel = page.getByRole("complementary", {
      name: "Uploads",
      exact: true,
    });
    await panel
      .getByRole("button", {
        name: "Uploads · 1",
        exact: true,
      })
      .click();
    await expect(
      panel.getByText("Select the original file to continue", {
        exact: true,
      }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await capture(page, "reselect-upload.png");
    await panel
      .getByRole("button", {
        name: "Select file to continue",
        exact: true,
      })
      .and(panel.locator("button"))
      .click();
    await panel.locator('input[type="file"]').setInputFiles({
      name: "same-size.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.alloc(bytes.length, 99),
    });
    await expect(
      panel.getByText(
        "This file differs from the original. Select the original file.",
        {
          exact: true,
        },
      ),
    ).toBeVisible();
    await panel
      .getByRole("button", {
        name: "Select file to continue",
        exact: true,
      })
      .and(panel.locator("button"))
      .click();
    await panel.locator('input[type="file"]').setInputFiles({
      name: "renamed-original.bin",
      mimeType: "application/octet-stream",
      buffer: bytes,
    });
    await expect(
      page.getByRole("link", {
        name: "original.bin",
        exact: false,
      }),
    ).toBeVisible();
    await expect(
      panel.getByText("Uploads · 0", {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    held = false;
    release?.();
  }
});
