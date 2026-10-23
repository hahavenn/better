import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies a note to an existing notes space", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Source space",
      }),
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Target space",
      }),
    ],
    Cookie,
  );
  const [sourceSpace, targetSpace] = data.success;
  if (!(sourceSpace && targetSpace)) {
    throw new Error("Spaces not created");
  }

  const targetNoteId = await NotesHelper.createOne(targetSpace.id, Cookie, {
    name: "Existing target note",
  });
  const sourceNoteId = await NotesHelper.createOne(sourceSpace.id, Cookie, {
    canBeComplete: true,
    name: "Note to copy",
  });
  await NotesValuesHelper.createOne(sourceSpace.id, sourceNoteId, Cookie, {
    complete: true,
    value: "Completed copied value",
  });
  await NotesValuesHelper.createOne(sourceSpace.id, sourceNoteId, Cookie, {
    complete: false,
    value: "Pending copied value",
  });

  await page.goto("/en");
  const sourceNote = page
    .getByRole("heading", {
      name: "Note to copy",
    })
    .locator("xpath=ancestor::li[1]");
  await sourceNote
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Copy to…",
    })
    .click();

  await expect(
    page.getByRole("button", {
      name: "Back",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      exact: true,
      name: "Create",
    }),
  ).toBeVisible();
  const copyTargets = page.locator('[data-action-log="note.copy"]');
  await expect(copyTargets).toHaveCount(1);
  await expect(copyTargets).toHaveText([
    "Target space",
  ]);

  await page
    .getByRole("button", {
      name: "Target space",
    })
    .click();
  await expect(page.getByText("Note copied")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Note to copy",
    }),
  ).toBeVisible();

  if (testInfo.project.name.startsWith("mobile")) {
    await page
      .getByRole("combobox", {
        name: "Spaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Target space",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Target space",
      })
      .click();
  }

  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "Note to copy",
    "Existing target note",
  ]);

  await page.reload();
  const copiedNote = page
    .getByRole("heading", {
      name: "Note to copy",
    })
    .locator("xpath=ancestor::li[1]");
  const expand = copiedNote.getByRole("button", {
    name: "Expand note values",
  });
  if (await expand.isVisible()) {
    await expand.click();
  }
  await expect(
    copiedNote.getByRole("checkbox", {
      name: "Completed copied value",
    }),
  ).toBeChecked();
  await expect(
    copiedNote.getByText("Pending copied value", {
      exact: true,
    }),
  ).toBeVisible();

  expect(targetNoteId).not.toBe(sourceNoteId);
});
