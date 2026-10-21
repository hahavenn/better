import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("selects notes through their full cards and resets selection", async ({
  authenticated,
}) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Selection workspace",
      }),
    ],
    Cookie,
  );
  const workspace = data.success[0];
  if (!workspace) {
    throw new Error("Workspace not created");
  }

  await NotesHelper.createOne(workspace.id, Cookie, {
    name: "First selectable note",
  });
  await NotesHelper.createOne(workspace.id, Cookie, {
    name: "Second selectable note",
  });
  await page.goto("/en");

  const firstSelection = page.getByRole("checkbox", {
    name: "Select note First selectable note",
  });
  const secondSelection = page.getByRole("checkbox", {
    name: "Select note Second selectable note",
  });
  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);

  await page
    .getByRole("button", {
      name: "Workspace actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select",
    })
    .click();

  await expect(
    page.getByText("Selected — 0", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(firstSelection).toBeVisible();
  await expect(secondSelection).toBeVisible();

  const firstNote = page
    .getByRole("heading", {
      name: "First selectable note",
    })
    .locator("xpath=ancestor::li[1]");
  await firstNote.click({
    position: {
      x: 120,
      y: 50,
    },
  });

  await expect(firstSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toBeVisible();

  await secondSelection.click();
  await expect(secondSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toBeVisible();

  await firstNote.click({
    position: {
      x: 120,
      y: 50,
    },
  });
  await expect(firstSelection).not.toBeChecked();
  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toBeVisible();

  await page
    .getByRole("button", {
      name: "Clear selection",
    })
    .click();

  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);
});
