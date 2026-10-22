import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves selected notes to an existing workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Selected move source",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Selected move target",
      }),
    ],
    Cookie,
  );
  const [sourceWorkspace, targetWorkspace] = data.success;
  if (!(sourceWorkspace && targetWorkspace)) {
    throw new Error("Workspaces not created");
  }

  const firstId = await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    name: "First selected move",
  });
  await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    afterId: firstId,
    name: "Second selected move",
  });
  await NotesHelper.createOne(targetWorkspace.id, Cookie, {
    name: "Existing target note",
  });

  await page.goto("/en");
  const selectWorkspace = async (name: string) => {
    if (testInfo.project.name.startsWith("mobile")) {
      await page
        .getByRole("combobox", {
          name: "Workspaces",
        })
        .click();
      await page
        .getByRole("option", {
          name,
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name,
        })
        .click();
    }
  };

  await selectWorkspace("Selected move source");
  await page
    .getByRole("button", {
      name: "Workspace actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all",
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
      name: "Move selected to…",
    })
    .click();
  await expect(
    page.locator('[data-action-log="note.selection.move.toWorkspace"]'),
  ).toHaveText([
    "Selected move target",
  ]);
  await page
    .getByRole("button", {
      name: "Selected move target",
    })
    .click();
  await expect(page.getByText("Notes moved")).toBeVisible();

  await selectWorkspace("Selected move target");
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "First selected move",
    "Second selected move",
    "Existing target note",
  ]);

  await selectWorkspace("Selected move source");
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveCount(0);
});
