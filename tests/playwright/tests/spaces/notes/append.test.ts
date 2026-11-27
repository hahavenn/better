import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("creates notes at the bottom on mobile and preserves both insertion positions after reload", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Append notes",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }
  const first = await NotesHelper.createOne(space.id, Cookie, {
    name: "Original first",
    items: Array.from(
      {
        length: 30,
      },
      (_, index) => ({
        ...NoteItemsHelper.createBaseData(null, {
          value: `Line ${index + 1}`,
        }),
        noteId: null,
      }),
    ),
  });
  await NotesHelper.createOne(space.id, Cookie, {
    name: "Original last",
    afterId: first,
  });
  await page.goto("/en");
  const footer = page.locator('[data-action-log="note.create.openAtEnd"]');
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await expect(footer).toHaveCount(0);
    await page.setViewportSize({
      width: 600,
      height: 844,
    });
  }
  await expect(footer).toHaveAccessibleName("Add note");
  await expect
    .poll(async () => {
      const bounds = await footer.boundingBox();
      const cards = await page
        .getByRole("heading", {
          level: 3,
        })
        .evaluateAll((headings) =>
          headings.map(
            (heading) =>
              heading.closest("li")?.getBoundingClientRect().bottom ??
              Number.POSITIVE_INFINITY,
          ),
        );
      return bounds && cards.length === 2
        ? cards.every((bottom) => bottom < bounds.y)
        : false;
    })
    .toBe(true);
  await footer.click();
  const input = page.getByLabel("New note name");
  await expect(input).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => globalThis.scrollY > 0))
    .toBe(true);
  await input.fill("Cancelled draft");
  await input.press("Escape");
  await expect(footer).toBeFocused();
  await footer.click();
  await input.fill("Appended note");
  await input.press("Enter");
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "Original first",
    "Original last",
    "Appended note",
  ]);
  await expect(footer).toBeFocused();
  await footer.click();
  await input.fill("Second appended note");
  await page.setViewportSize({
    width: 1000,
    height: 900,
  });
  await expect(input).toHaveValue("Second appended note");
  await input.press("Enter");
  await expect(
    page.getByRole("heading", {
      name: "Second appended note",
      exact: true,
    }),
  ).toBeVisible();
  await expect(footer).toHaveCount(0);
  await page.locator('[data-action-log="note.create.open"]').click();
  await input.fill("Prepended note");
  await input.press("Enter");
  await page.reload();
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "Prepended note",
    "Original first",
    "Original last",
    "Appended note",
    "Second appended note",
  ]);
});
