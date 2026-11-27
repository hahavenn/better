import { expect } from "@playwright/test";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("edits native text with caret, undo, plain paste, blur saving and failed-save recovery", {
  tag: [
    "@spaces",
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
    name: null,
  });
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: null,
  });
  const itemId = await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
    value: "Original item",
  });
  await page.goto("/en");

  const spaceTitle = page.locator('h1[data-action-log="space.name.edit"]');
  await expect(spaceTitle).toHaveText("");
  expect((await spaceTitle.boundingBox())?.height).toBeGreaterThan(0);
  await spaceTitle.click();
  await expect(spaceTitle).toHaveAttribute("contenteditable", "plaintext-only");
  await spaceTitle.fill("Named space");
  await spaceTitle.press("Tab");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Named space",
    }),
  ).toBeVisible();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  const noteTitle = page.locator('h3[data-action-log="note.name.edit"]');
  await expect(noteTitle).toHaveText("");
  expect((await noteTitle.boundingBox())?.height).toBeGreaterThan(0);
  await noteTitle.click();
  await noteTitle.fill("Named note");
  await noteTitle.press("Tab");
  await expect(
    page.getByRole("heading", {
      name: "Named note",
      exact: true,
    }),
  ).toBeVisible();

  // Click a measured character boundary and keep the native element and caret.
  const text = page.getByRole("button", {
    name: "Original item",
    exact: true,
  });
  const native = await text.locator("..").elementHandle();
  const point = await text.evaluate((element) => {
    const range = document.createRange();
    range.setStart(element.firstChild ?? element, 5);
    range.collapse(true);
    const rect = range.getBoundingClientRect();
    return {
      x: rect.x,
      y: rect.y + rect.height / 2,
    };
  });
  await page.mouse.click(point.x, point.y);
  const editor = page.getByRole("textbox");
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((element, previous) => element === previous, native),
  ).toBe(true);
  const caret = await editor.evaluate(() => getSelection()?.anchorOffset);
  expect(caret).toBe(5);
  await editor.pressSequentially("X");
  await expect(editor).toHaveText("OrigiXnal item");
  await editor.press("Control+z");
  await expect(editor).toHaveText("Original item");
  await editor.press("Escape");
  await expect(text).toBeVisible();

  await text.click();
  await editor.fill("First");
  await editor.press("End");
  await editor.press("Shift+Enter");
  await editor.pressSequentially("Second");
  await editor.press("Enter");
  await expect(editor).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "First Second",
      exact: true,
    }),
  ).toBeVisible();
  const multiline = page.getByRole("button", {
    name: "First Second",
    exact: true,
  });
  await multiline.click();
  await expect(editor).toHaveText("First\nSecond");

  await page.context().grantPermissions([
    "clipboard-read",
    "clipboard-write",
  ]);
  await page.evaluate(async () => {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob(
          [
            "<img src=x> plain",
          ],
          {
            type: "text/plain",
          },
        ),
        "text/html": new Blob(
          [
            '<b>formatted</b><img src="invalid">',
          ],
          {
            type: "text/html",
          },
        ),
      }),
    ]);
  });
  await editor.press("Control+a");
  await editor.press("Control+v");
  await expect(editor).toHaveText("<img src=x> plain");
  await expect(editor.locator("img, b")).toHaveCount(0);
  await editor.press("Control+z");
  await expect(editor).toHaveText("First\nSecond");

  const endpoint = NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, itemId);
  await page.route(
    endpoint,
    (route) =>
      route.fulfill({
        status: 500,
        json: {
          statusCode: 500,
          statusMessage: "Temporary failure",
        },
      }),
    {
      times: 1,
    },
  );
  await editor.fill("Retry item draft");
  const failed = page.waitForResponse(
    (response) =>
      response.url().endsWith(endpoint) && response.status() === 500,
  );
  await editor.press("Tab");
  await failed;
  await expect(editor).toBeFocused();
  await expect(editor).toHaveText("Retry item draft");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await editor.press("Enter");
  await expect(editor).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Named space",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Named note",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Retry item draft",
      exact: true,
    }),
  ).toBeVisible();
  const { space } = await SpacesHelper.getById(Cookie, spaceId);
  expect(space.name).toBe("Named space");
  if (space.type !== "notes") {
    throw new Error("Expected Notes space");
  }
  expect(space.values[0]?.name).toBe("Named note");
  expect(space.values[0]?.items[0]?.value).toBe("Retry item draft");
  await page
    .getByRole("button", {
      name: "Retry item draft",
      exact: true,
    })
    .click();
  await editor.fill("");
  await editor.press("Backspace");
  const deletion = page.getByRole("alertdialog", {
    name: "Delete note item",
    exact: true,
  });
  await expect(deletion).toBeVisible();
  await deletion
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();
  await expect(deletion).toHaveCount(0);
  await expect(editor).toHaveText("");
  await editor.press("Backspace");
  await expect(deletion).toBeVisible();
  await deletion
    .getByRole("button", {
      name: "Delete",
      exact: true,
    })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Retry item draft",
      exact: true,
    }),
  ).toHaveCount(0);
});
