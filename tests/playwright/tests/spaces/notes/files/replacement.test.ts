import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import waitForSource from "~~/tests/playwright/helpers/waitForUploadSource.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("replaces one attachment after a paused reload while preserving its caption, state and copy", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Replace attachment",
    canBeComplete: true,
  });
  const original = await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    new Uint8Array([
      1,
    ]),
    {
      name: "original.txt",
      mime: "text/plain",
    },
  );
  const copy = await NoteItemsHelper.duplicate(
    spaceId,
    noteId,
    original.itemId,
    Cookie,
  );
  expect(copy.status).toBe(201);
  expect(
    (
      await NoteItemsHelper.patch(spaceId, noteId, original.itemId, Cookie, {
        value: "Keep this caption",
        complete: true,
      })
    ).status,
  ).toBe(204);
  const initialSpace = (await SpacesHelper.getById(Cookie, spaceId)).space;
  const before = initialSpace.values
    .flatMap((note) => note.items)
    .find((entry) => entry.id === original.itemId);
  if (!before) {
    throw new Error("Missing original attachment");
  }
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
    await waitForNuxtHydration(page);
    const item = page
      .getByText("Keep this caption", {
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await expect(item).toBeVisible();
    await item.hover();
    await item.locator('[data-action-log="noteItem.menu.toggle"]').click();
    await expect(
      item.locator('[data-action-log="noteItem.replace.open"]'),
    ).toBeEnabled();
    await page.screenshot({
      animations: "disabled",
      path: test.info().outputPath("replace-file-menu.png"),
    });
    const choosing = page.waitForEvent("filechooser");
    await item.locator('[data-action-log="noteItem.replace.open"]').click();
    const reservation = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/notes/uploads") &&
        response.request().method() === "POST",
    );
    const bytes = Buffer.alloc(4096, 23);
    await (await choosing).setFiles({
      name: "replacement.pdf",
      mimeType: "application/pdf",
      buffer: bytes,
    });
    const [record] = await (await reservation).json();
    expect(record.replacement).toEqual({
      itemId: original.itemId,
      fileId: original.file.id,
    });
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
    await expect(
      item.getByRole("link", {
        name: "original.txt",
        exact: false,
      }),
    ).toBeVisible();
    const pausedSpace = (await SpacesHelper.getById(Cookie, spaceId)).space;
    expect(pausedSpace.values.flatMap((note) => note.items)).toContainEqual(
      before,
    );
    held = false;
    release?.();
    await page.reload();
    await waitForNuxtHydration(page);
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
    await expect(
      item.getByRole("link", {
        name: "original.txt",
        exact: false,
      }),
    ).toBeVisible();
    await item.hover();
    await item.locator('[data-action-log="noteItem.menu.toggle"]').click();
    await expect(
      item.locator('[data-action-log="noteItem.replace.open"]'),
    ).toBeDisabled();
    await page.keyboard.press("Escape");
    await panel
      .getByRole("button", {
        name: "Resume",
        exact: true,
      })
      .click();
    await expect(
      item.getByRole("link", {
        name: "replacement.pdf",
        exact: false,
      }),
    ).toBeVisible();
    await expect(
      item.getByText("Keep this caption", {
        exact: true,
      }),
    ).toBeVisible();
    const completedSpace = (await SpacesHelper.getById(Cookie, spaceId)).space;
    const completedItems = completedSpace.values.flatMap((note) => note.items);
    const after = completedItems.find((entry) => entry.id === original.itemId);
    if (!after) {
      throw new Error("Missing replaced attachment");
    }
    expect(after).toMatchObject({
      ...before,
      fileId: record.id,
      file: {
        id: record.id,
        name: "replacement.pdf",
        mime: "application/pdf",
        size: bytes.length,
      },
      type: "pdf",
      updatedAt: after.updatedAt,
    });
    expect(after.updatedAt > before.updatedAt).toBe(true);
    expect(
      completedItems.find((entry) => entry.id === copy.body?.id)?.fileId,
    ).toBe(original.file.id);
    await expect(
      page.getByRole("link", {
        name: "original.txt",
        exact: false,
      }),
    ).toHaveCount(1);
  } finally {
    held = false;
    release?.();
  }
});
