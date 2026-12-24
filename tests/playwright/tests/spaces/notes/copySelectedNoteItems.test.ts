import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies selected note items to another note", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Selected item copy space",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }

  const sourceNoteId = await NotesHelper.createOne(space.id, Cookie, {
    name: "Selected item copy source",
  });
  await NotesHelper.createOne(space.id, Cookie, {
    afterId: sourceNoteId,
    name: "Selected item copy target",
  });
  await NoteItemsHelper.createOne(space.id, sourceNoteId, Cookie, {
    value: "First copied selection item",
  });
  await NoteItemsHelper.createOne(space.id, sourceNoteId, Cookie, {
    value: "Second copied selection item",
  });

  await page.goto("/en");

  const sourceNote = page
    .getByRole("heading", {
      name: "Selected item copy source",
    })
    .locator("xpath=ancestor::li[1]");
  const targetNote = page
    .getByRole("heading", {
      name: "Selected item copy target",
    })
    .locator("xpath=ancestor::li[1]");

  await sourceNote
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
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
      name: "Copy to…",
    })
    .click();
  const panel = page.getByRole("dialog");
  const destination = panel.getByRole("combobox", {
    name: "Copy to:",
  });
  await expect(
    panel.getByRole("button", {
      name: "Create space",
      exact: true,
    }),
  ).toBeVisible();
  await expect(destination).toContainText("(current)");
  await panel
    .getByRole("combobox", {
      name: "Note",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("option", {
      name: "Selected item copy source",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("option", {
      name: "Selected item copy target",
      exact: true,
    })
    .click();
  const confirm = panel.getByRole("button", {
    name: "Confirm",
    exact: true,
  });
  await confirm.click();
  await expect(page.getByText("Selected note items copied")).toBeVisible();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    sourceNote.getByText("First copied selection item", {
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(
    targetNote.getByText("First copied selection item", {
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(
    targetNote.getByText("Second copied selection item", {
      exact: true,
    }),
  ).toHaveCount(1);
});
