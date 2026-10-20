import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const CREATE_ROUTE_REGEX = /\/en\/create\?type=notes$/;
const HOME_ROUTE_REGEX = /\/en\/?$/;

test("copies a note while creating a notes workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        name: "Source workspace",
      }),
    ],
    Cookie,
  );
  const sourceWorkspace = data.success[0];
  if (!sourceWorkspace) {
    throw new Error("Source workspace not created");
  }
  const sourceWorkspaceId = sourceWorkspace.id;
  const sourceNoteId = await NotesHelper.createOne(sourceWorkspaceId, Cookie, {
    canBeComplete: true,
    name: "Note for new workspace",
  });
  await NotesValuesHelper.createOne(sourceWorkspaceId, sourceNoteId, Cookie, {
    complete: true,
    value: "Copied creation value",
  });

  const openCopyCreation = async (targetCount: number) => {
    const note = page
      .getByRole("heading", {
        name: "Note for new workspace",
      })
      .locator("xpath=ancestor::li[1]");
    await note
      .getByRole("button", {
        name: "Note actions",
      })
      .click();
    await page
      .getByRole("button", {
        name: "Copy to…",
      })
      .click();
    await expect(page.locator('[data-action-log="note.copy"]')).toHaveCount(
      targetCount,
    );
    await page
      .getByRole("button", {
        exact: true,
        name: "Create",
      })
      .click();
    await expect(page).toHaveURL(CREATE_ROUTE_REGEX);
  };

  await page.goto("/en");
  await openCopyCreation(0);
  const typeSelect = page.getByRole("combobox", {
    name: "Type",
  });
  await expect(typeSelect).toContainText("Notes");
  await expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");

  await page.reload();
  await waitForNuxtHydration(page);
  await expect(typeSelect).toContainText("Notes");
  await expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");
  await page.getByLabel("Name").fill("Workspace after refresh");
  await page.getByLabel("Description").fill("Created without the snapshot");
  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Note for new workspace",
    }),
  ).toHaveCount(0);

  if (testInfo.project.name.startsWith("mobile")) {
    await page
      .getByRole("combobox", {
        name: "Workspaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Source workspace",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Source workspace",
      })
      .click();
  }

  await openCopyCreation(1);
  await page.getByLabel("Name").fill("Created copy workspace");
  await page.getByLabel("Description").fill("Created from note copy");
  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  const copiedNote = page
    .getByRole("heading", {
      name: "Note for new workspace",
    })
    .locator("xpath=ancestor::li[1]");
  await expect(copiedNote).toBeVisible();

  await page.reload();
  const expand = copiedNote.getByRole("button", {
    name: "Expand note values",
  });
  if (await expand.isVisible()) {
    await expand.click();
  }
  await expect(
    copiedNote.getByRole("checkbox", {
      name: "Copied creation value",
    }),
  ).toBeChecked();
});
