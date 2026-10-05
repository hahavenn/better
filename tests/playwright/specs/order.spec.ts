import { expect } from "@playwright/test";

import { createNote, createWorkspace } from "../helpers/data.js";
import capture from "../helpers/visual.js";

import { test } from "../fixtures/test.js";

test("keeps workspace and note order after reload", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const firstWorkspaceId = await createWorkspace(
    Cookie,
    user,
    "First workspace",
  );
  await createWorkspace(Cookie, user, "Second workspace");
  const thirdWorkspaceId = await createWorkspace(
    Cookie,
    user,
    "Third workspace",
  );

  const firstNoteId = await createNote(firstWorkspaceId, Cookie, "First note");
  const secondNoteId = await createNote(
    firstWorkspaceId,
    Cookie,
    "Second note",
    false,
    firstNoteId,
  );
  await createNote(firstWorkspaceId, Cookie, "Third note", false, secondNoteId);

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
    const thirdWorkspace = page.getByRole("tab", {
      name: "Third workspace",
    });
    await thirdWorkspace.click();
    await thirdWorkspace.press("Alt+ArrowLeft");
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
  expect(thirdWorkspaceId).not.toBe(firstWorkspaceId);
});
