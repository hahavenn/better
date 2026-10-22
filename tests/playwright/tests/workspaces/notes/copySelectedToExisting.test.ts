import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies selected notes to an existing workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Selected copy source",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Selected copy target",
      }),
    ],
    Cookie,
  );
  const [sourceWorkspace, targetWorkspace] = data.success;
  if (!(sourceWorkspace && targetWorkspace)) {
    throw new Error("Workspaces not created");
  }

  const firstId = await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    name: "First selected copy",
  });
  await NotesHelper.createOne(sourceWorkspace.id, Cookie, {
    afterId: firstId,
    name: "Second selected copy",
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

  await selectWorkspace("Selected copy source");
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
      name: "Copy selected to…",
    })
    .click();

  await expect(
    page.getByRole("button", {
      name: "Back",
    }),
  ).toBeVisible();
  await expect(
    page.locator('[data-action-log="note.selection.copy.toWorkspace"]'),
  ).toHaveText([
    "Selected copy target",
  ]);

  await page
    .getByRole("button", {
      name: "Selected copy target",
    })
    .click();
  await expect(page.getByText("Selected notes copied")).toBeVisible();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toHaveCount(0);

  await selectWorkspace("Selected copy target");
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "First selected copy",
    "Second selected copy",
    "Existing target note",
  ]);

  await selectWorkspace("Selected copy source");
  await expect(
    page.getByRole("heading", {
      name: "First selected copy",
    }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("heading", {
      name: "Second selected copy",
    }),
  ).toHaveCount(1);
});
