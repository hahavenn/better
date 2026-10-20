import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves a note to an existing notes workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Move source workspace",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Move target workspace",
      }),
    ],
    Cookie,
  );
  const [sourceWorkspace, targetWorkspace] = data.success;
  if (!(sourceWorkspace && targetWorkspace)) {
    throw new Error("Workspaces not created");
  }

  await NotesHelper.createOne(targetWorkspace.id, Cookie, {
    name: "Existing target note",
  });
  const sourceNoteId = await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    canBeComplete: true,
    name: "Note to move",
  });
  await NotesValuesHelper.createOne(sourceWorkspace.id, sourceNoteId, Cookie, {
    complete: true,
    value: "Completed moved value",
  });
  await NotesValuesHelper.createOne(sourceWorkspace.id, sourceNoteId, Cookie, {
    complete: false,
    value: "Pending moved value",
  });

  await page.goto("/en");
  const sourceNote = page
    .getByRole("heading", {
      name: "Note to move",
    })
    .locator("xpath=ancestor::li[1]");
  await sourceNote
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Move to…",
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
  const moveTargets = page.locator('[data-action-log="note.move"]');
  await expect(moveTargets).toHaveCount(1);
  await expect(moveTargets).toHaveText([
    "Move target workspace",
  ]);

  await page
    .getByRole("button", {
      name: "Move target workspace",
    })
    .click();
  await expect(page.getByText("Note moved")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Note to move",
    }),
  ).toHaveCount(0);

  const selectTarget = async () => {
    if (testInfo.project.name.startsWith("mobile")) {
      await page
        .getByRole("combobox", {
          name: "Workspaces",
        })
        .click();
      await page
        .getByRole("option", {
          name: "Move target workspace",
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name: "Move target workspace",
        })
        .click();
    }
  };

  await selectTarget();

  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "Note to move",
    "Existing target note",
  ]);
  await page.reload();
  await selectTarget();

  const movedNote = page
    .getByRole("heading", {
      name: "Note to move",
    })
    .locator("xpath=ancestor::li[1]");
  const expand = movedNote.getByRole("button", {
    name: "Expand note values",
  });
  if (await expand.isVisible()) {
    await expand.click();
  }
  await expect(
    movedNote.getByRole("checkbox", {
      name: "Completed moved value",
    }),
  ).toBeChecked();
  await expect(
    movedNote.getByText("Pending moved value", {
      exact: true,
    }),
  ).toBeVisible();
});
