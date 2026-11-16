import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("always confirms and deletes every note", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Clear all notes space",
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: true,
          progressBar: false,
        },
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }

  await NotesHelper.createOne(space.id, Cookie, {
    name: "First note to clear",
  });
  await NotesHelper.createOne(space.id, Cookie, {
    name: "Second note to clear",
  });
  await page.goto("/en");

  await expect(
    page.getByRole("heading", {
      name: "First note to clear",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Second note to clear",
    }),
  ).toBeVisible();

  const openSpaceMenu = () =>
    page
      .getByRole("button", {
        name: "Space actions",
      })
      .click();

  await openSpaceMenu();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all",
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Selected — 2",
    }),
  ).toBeVisible();

  await openSpaceMenu();
  await page
    .getByRole("button", {
      exact: true,
      name: "Delete all notes",
    })
    .click();
  let confirmation = page.getByRole("alertdialog", {
    name: "Delete all notes",
  });
  await expect(confirmation).toContainText(
    "Delete all notes? This action cannot be undone",
  );
  await confirmation
    .getByRole("button", {
      name: "Cancel",
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "First note to clear",
    }),
  ).toBeVisible();

  await openSpaceMenu();
  await page
    .getByRole("button", {
      exact: true,
      name: "Delete all notes",
    })
    .click();
  confirmation = page.getByRole("alertdialog", {
    name: "Delete all notes",
  });
  await confirmation
    .getByRole("button", {
      name: "Delete",
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "First note to clear",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Second note to clear",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Selected — 2",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Create your first note",
    }),
  ).toBeVisible();

  await openSpaceMenu();
  await expect(
    page.getByRole("button", {
      exact: true,
      name: "Delete all notes",
    }),
  ).toBeDisabled();
});
