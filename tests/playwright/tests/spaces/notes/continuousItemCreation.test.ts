import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps the input visible while adding note items continuously", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    canBeComplete: true,
    name: "Long note",
  });
  await NoteItemsHelper.create(
    spaceId,
    noteId,
    Cookie,
    Array.from(
      {
        length: 18,
      },
      (_, index) =>
        NoteItemsHelper.createBaseData(noteId, {
          value: `Existing item ${index + 1}`,
        }),
    ),
  );
  await page.goto("/en");

  const note = page
    .getByRole("heading", {
      name: "Long note",
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Add note item",
    })
    .click();
  const input = note.getByLabel("Enter new note item");

  const addAndAssertVisible = async (value: string) => {
    await input.fill(value);
    await input.press("Enter");
    await expect(
      note.getByText(value, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(input).toBeFocused();
    await expect
      .poll(() =>
        input.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const viewport = window.visualViewport;
          const viewportLeft = viewport?.offsetLeft ?? 0;
          const viewportTop = viewport?.offsetTop ?? 0;
          const viewportRight = viewportLeft + (viewport?.width ?? innerWidth);
          const viewportBottom =
            viewportTop + (viewport?.height ?? innerHeight);

          return (
            rect.left >= viewportLeft &&
            rect.right <= viewportRight &&
            rect.top >= viewportTop &&
            rect.bottom <= viewportBottom
          );
        }),
      )
      .toBe(true);
  };

  await addAndAssertVisible("Continuous item 1");
  await addAndAssertVisible("Continuous item 2");
  await addAndAssertVisible("Continuous item 3");
});
