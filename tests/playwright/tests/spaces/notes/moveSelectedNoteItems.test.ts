import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves selected note items to another note", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Selected item move space",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }

  const sourceNoteId = await NotesHelper.createOne(space.id, Cookie, {
    name: "Selected item move source",
  });
  await NotesHelper.createOne(space.id, Cookie, {
    afterId: sourceNoteId,
    name: "Selected item move target",
  });
  await NoteItemsHelper.createOne(space.id, sourceNoteId, Cookie, {
    value: "First moved selection item",
  });
  await NoteItemsHelper.createOne(space.id, sourceNoteId, Cookie, {
    value: "Second moved selection item",
  });

  await page.goto("/en");

  const sourceNote = page
    .getByRole("heading", {
      name: "Selected item move source",
    })
    .locator("xpath=ancestor::li[1]");
  const targetNote = page
    .getByRole("heading", {
      name: "Selected item move target",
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
      name: "Move to…",
    })
    .click();
  const panel = page.getByRole("dialog");
  const destination = panel.getByRole("combobox", {
    name: "Move to:",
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
      name: "Selected item move source",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("option", {
      name: "Selected item move target",
      exact: true,
    })
    .click();
  const confirm = panel.getByRole("button", {
    name: "Confirm",
    exact: true,
  });
  await confirm.click();
  await expect(page.getByText("Selected note items moved")).toBeVisible();
  await expect(
    sourceNote.getByText("First moved selection item", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    sourceNote.getByText("Second moved selection item", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    targetNote.getByText("First moved selection item", {
      exact: true,
    }),
  ).toHaveCount(1);
  await expect(
    targetNote.getByText("Second moved selection item", {
      exact: true,
    }),
  ).toHaveCount(1);
});
