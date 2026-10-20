import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies a note value while creating a workspace", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, user.id);
  await WorkspacesHelper.patch(
    workspaceId,
    {
      name: "New value copy source",
    },
    Cookie,
  );
  const noteId = await NotesHelper.createOne(workspaceId, Cookie, {
    canBeComplete: true,
    name: "New value copy note",
  });
  await NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
    complete: true,
    value: "Copied into created workspace",
  });

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "New value copy note",
    })
    .locator("xpath=ancestor::li[1]");
  const sourceExpand = source.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await sourceExpand.click();
  }
  await source
    .getByRole("button", {
      name: "Note value actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Copy to…",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Create",
    })
    .click();

  await page.getByLabel("Name").fill("Created value copy target");
  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  const targetNote = page
    .getByRole("list", {
      name: "Notes",
    })
    .locator(":scope > li")
    .first();
  const targetExpand = targetNote.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await targetExpand.click();
  }
  await expect(
    targetNote.getByText("Copied into created workspace", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", {
      name: "Copied into created workspace",
    }),
  ).toHaveCount(0);

  await page.reload();
  if (testInfo.project.name.startsWith("mobile")) {
    await page
      .getByRole("combobox", {
        name: "Workspaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Created value copy target",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Created value copy target",
      })
      .click();
  }
  const reloadedTargetNote = page
    .getByRole("list", {
      name: "Notes",
    })
    .locator(":scope > li")
    .first();
  const reloadedTargetExpand = reloadedTargetNote.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await reloadedTargetExpand.click();
  }
  await expect(
    reloadedTargetNote.getByText("Copied into created workspace", {
      exact: true,
    }),
  ).toBeVisible();
});
