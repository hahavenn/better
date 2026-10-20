import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies a note to an existing notes workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Source workspace",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Target workspace",
      }),
    ],
    Cookie,
  );
  const [sourceWorkspace, targetWorkspace] = data.success;
  if (!(sourceWorkspace && targetWorkspace)) {
    throw new Error("Workspaces not created");
  }

  const targetNoteId = await NotesHelper.createOne(targetWorkspace.id, Cookie, {
    name: "Existing target note",
  });
  const sourceNoteId = await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    canBeComplete: true,
    name: "Note to copy",
  });
  await NotesValuesHelper.createOne(sourceWorkspace.id, sourceNoteId, Cookie, {
    complete: true,
    value: "Completed copied value",
  });
  await NotesValuesHelper.createOne(sourceWorkspace.id, sourceNoteId, Cookie, {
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
    "Target workspace",
  ]);

  await page
    .getByRole("button", {
      name: "Target workspace",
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
        name: "Workspaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Target workspace",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Target workspace",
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
