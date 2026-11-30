import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import ItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test.use({
  permissions: [
    "clipboard-read",
    "clipboard-write",
  ],
});

test("copies text, image and caption separately and wraps image actions beside a first-line icon", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    themePalette: "violet",
  });
  const space = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Clipboard",
    description: null,
  });
  const noteId = await NotesHelper.createOne(space, Cookie, {
    name: "Clipboard note",
  });
  const value = "First line\nSecond  line";
  await ItemsHelper.createOne(space, noteId, Cookie, {
    value,
  });
  const image = await NoteFilesHelper.publish(
    Cookie,
    space,
    noteId,
    await readFile("tests/fixtures/files/sampleImage.png"),
    {
      mime: "image/png",
      name: "Clipboard.png",
    },
  );
  await page.goto("/ru");
  const note = page
    .getByRole("heading", {
      name: "Clipboard note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  const textRow = note
    .locator('[data-tutorial-target="notes-item-row"]')
    .filter({
      hasText: "First line",
    });
  await textRow.hover();
  await textRow.locator('[data-action-log="noteItem.menu.toggle"]').click();
  await page
    .locator('[data-action-log="noteItem.clipboard.text.copy"]')
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(value);
  await expect(
    page.getByText("Текст скопирован", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Закрыть уведомление",
      exact: true,
    })
    .click();
  const imageRow = note
    .locator('[data-tutorial-target="notes-item-row"]')
    .filter({
      hasText: "Clipboard.png",
    });
  await imageRow.hover();
  await imageRow.locator('[data-action-log="noteItem.menu.toggle"]').click();
  await expect(
    page.locator('[data-action-log="noteItem.clipboard.text.copy"]'),
  ).toHaveCount(0);
  const imageAction = page.locator(
    '[data-action-log="noteItem.clipboard.image.copy"]',
  );
  await page.mouse.move(0, 0);
  const geometry = await imageAction.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && !node.textContent?.trim()) {
      node = walker.nextNode();
    }
    if (!node) {
      throw new Error("Missing action label");
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [
      ...range.getClientRects(),
    ];
    const first = lines[0];
    const icon = element
      .querySelector('[aria-hidden="true"]')
      ?.getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    return {
      lines: lines.length,
      firstCenter: first ? first.top + first.height / 2 : null,
      iconCenter: icon ? icon.top + icon.height / 2 : null,
      left: bounds.left,
      right: bounds.right,
    };
  });
  expect(geometry.lines).toBeGreaterThan(1);
  expect(geometry.firstCenter).not.toBeNull();
  expect(geometry.iconCenter).not.toBeNull();
  expect(
    Math.abs((geometry.firstCenter ?? 0) - (geometry.iconCenter ?? 0)),
  ).toBeLessThan(2);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  await capture(page, "clipboard-actions.png", {
    fullPage: false,
  });
  await imageAction.click();
  await expect(
    page.getByText("Изображение скопировано", {
      exact: true,
    }),
  ).toBeVisible();
  const png = await page.evaluate(async () => {
    const item = (await navigator.clipboard.read())[0];
    if (!item) {
      throw new Error("No clipboard item");
    }
    const blob = await item.getType("image/png");
    return [
      ...new Uint8Array(await blob.arrayBuffer()).slice(0, 8),
    ];
  });
  expect(png).toEqual([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
  ]);
  const caption = "Caption\nwith  spaces";
  expect(
    (
      await ItemsHelper.patch(space, noteId, image.itemId, Cookie, {
        value: caption,
      })
    ).status,
  ).toBe(204);
  await page.reload();
  await imageRow.hover();
  await imageRow.locator('[data-action-log="noteItem.menu.toggle"]').click();
  await expect(imageAction).toBeVisible();
  await page
    .locator('[data-action-log="noteItem.clipboard.text.copy"]')
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(caption);
});
