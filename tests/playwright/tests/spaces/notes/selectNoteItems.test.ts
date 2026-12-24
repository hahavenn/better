import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const LOADING_OUTLINE_CLASS_REGEX = /loading_outline/;

test("selects, duplicates and deletes note items", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Item selection space",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }

  const noteId = await NotesHelper.createOne(space.id, Cookie, {
    name: "Selectable items",
  });
  await NoteItemsHelper.createOne(space.id, noteId, Cookie, {
    value: "First selectable item",
  });
  await NoteItemsHelper.createOne(space.id, noteId, Cookie, {
    value: "Second selectable item",
  });

  await page.goto("/en");

  const note = page
    .getByRole("heading", {
      name: "Selectable items",
    })
    .locator("xpath=ancestor::li[1]");
  const openNoteActions = async () => {
    await note
      .getByRole("button", {
        name: "Note actions",
      })
      .click();
  };
  const firstSelection = note.getByRole("checkbox", {
    name: "Select note item First selectable item",
  });
  const secondSelection = note.getByRole("checkbox", {
    name: "Select note item Second selectable item",
  });

  const firstItem = note
    .getByText("First selectable item", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await firstItem.hover();
  await firstItem
    .getByRole("button", {
      name: "Note item actions",
    })
    .click();
  await page
    .locator('[data-action-log="noteItem.selection.start"]:visible')
    .click();
  await expect(firstSelection).toBeChecked();
  await expect(secondSelection).not.toBeChecked();
  await page
    .locator('[data-action-log="noteItem.selection.reset"]:visible')
    .click();
  await expect(firstSelection).toHaveCount(0);

  await openNoteActions();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select items",
    })
    .click();

  await expect(note).toHaveClass(LOADING_OUTLINE_CLASS_REGEX);
  await expect(firstSelection).toBeVisible();
  await firstSelection.click();
  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toBeVisible();

  await openNoteActions();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all items",
    })
    .click();
  await expect(firstSelection).toBeChecked();
  await firstSelection.click();
  await page.mouse.move(0, 0);
  await expect(firstSelection).not.toBeChecked();
  await expect(firstSelection.locator(".box")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(firstSelection).toBeFocused();
  await expect(firstSelection).toHaveCSS("outline-style", "solid");
  await firstSelection.press("Space");
  await expect(firstSelection).toBeChecked();

  await expect(secondSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toBeVisible();

  await openNoteActions();
  await page.locator('[data-action-log="noteItem.selection.clearAll"]').click();
  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);
  await expect(note).not.toHaveClass(LOADING_OUTLINE_CLASS_REGEX);

  await openNoteActions();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all items",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Selected — 2",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Duplicate",
    })
    .click();

  await expect(
    note.getByText("First selectable item", {
      exact: true,
    }),
  ).toHaveCount(2);
  await expect(
    note.getByText("Second selectable item", {
      exact: true,
    }),
  ).toHaveCount(2);
  await expect(page.getByText("Selected note items duplicated")).toBeVisible();

  await openNoteActions();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all items",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Selected — 4",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Delete",
    })
    .click();

  const confirmation = page.getByRole("alertdialog", {
    name: "Delete selected note items",
  });
  await expect(confirmation).toContainText("Delete selected note items (4)?");
  await confirmation
    .getByRole("button", {
      exact: true,
      name: "Delete",
    })
    .click();

  await expect(
    note.getByText("First selectable item", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    note.getByText("Second selectable item", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(page.getByText("Selected note items deleted")).toBeVisible();
});
