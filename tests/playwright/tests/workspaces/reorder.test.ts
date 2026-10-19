import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps workspace and note order after reload", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.472Z",
        description: "First workspace description",
        name: "First workspace",
        updatedAt: "2026-04-26T15:49:30.472Z",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.473Z",
        description: "Second workspace description",
        name: "Second workspace",
        updatedAt: "2026-04-26T15:49:30.473Z",
      }),
      WorkspacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.474Z",
        description: "Third workspace description",
        name: "Third workspace",
        updatedAt: "2026-04-26T15:49:30.474Z",
      }),
    ],
    Cookie,
  );
  const [firstWorkspace, , thirdWorkspace] = data.success;
  if (!(firstWorkspace && thirdWorkspace)) {
    throw new Error("Workspaces not created");
  }

  const firstNoteId = await NotesHelper.createOne(firstWorkspace.id, Cookie, {
    name: "First note",
  });
  const secondNoteId = await NotesHelper.createOne(firstWorkspace.id, Cookie, {
    afterId: firstNoteId,
    name: "Second note",
  });
  await NotesHelper.createOne(firstWorkspace.id, Cookie, {
    afterId: secondNoteId,
    name: "Third note",
  });

  await page.goto("/en");
  const isMobile = testInfo.project.name.startsWith("mobile");
  if (isMobile) {
    const workspaceSelect = page.getByRole("combobox", {
      name: "Workspaces",
    });
    await workspaceSelect.click();
    await expect(page.getByRole("option")).toHaveText([
      "First workspace",
      "Second workspace",
      "Third workspace",
    ]);
    await page
      .getByRole("option", {
        name: "First workspace",
      })
      .click();
  } else {
    const thirdWorkspaceTab = page.getByRole("tab", {
      name: "Third workspace",
    });
    await thirdWorkspaceTab.click();
    await thirdWorkspaceTab.press("Alt+ArrowLeft");
    await page.reload();
    await expect(page.getByRole("tab")).toHaveText([
      "First workspace",
      "Third workspace",
      "Second workspace",
    ]);
    await page
      .getByRole("tab", {
        name: "First workspace",
      })
      .click();
  }

  await expect(
    page.getByRole("heading", {
      name: "First note",
    }),
  ).toBeVisible();

  if (testInfo.project.name.startsWith("desktop")) {
    await page
      .getByRole("button", {
        name: "Workspace actions",
      })
      .click();
    await page
      .getByRole("checkbox", {
        name: "Drag mode",
      })
      .click();
    await page
      .getByRole("heading", {
        name: "Third note",
      })
      .locator("xpath=ancestor::li[1]")
      .getByRole("button", {
        name: "Drag note",
      })
      .press("Alt+ArrowLeft");
    await page.reload();
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "First note",
      "Third note",
      "Second note",
    ]);
  } else {
    await page.reload();
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "First note",
      "Second note",
      "Third note",
    ]);
  }

  await capture(page, "ordered-workspace.png");

  if (isMobile) {
    await page
      .getByRole("combobox", {
        name: "Workspaces",
      })
      .click();
    await expect(
      page.getByRole("option", {
        name: "Third workspace",
      }),
    ).toBeVisible();
  } else {
    await expect(
      page.getByRole("tab", {
        name: "Third workspace",
      }),
    ).toBeVisible();
  }
  expect(thirdWorkspace.id).not.toBe(firstWorkspace.id);
});
