import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("persists notes settings and keeps drag mode session-only", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await WorkspacesHelper.create(
    [
      WorkspacesHelper.notes.createBaseData(user.id, {
        description: "Settings workspace description",
        name: "Settings workspace",
      }),
    ],
    Cookie,
  );
  const workspace = data.success[0];
  if (!workspace) {
    throw new Error("Workspace not created");
  }
  const noteId = await NotesHelper.createOne(workspace.id, Cookie, {
    canBeComplete: true,
    name: "Settings note",
  });
  await NotesValuesHelper.createOne(workspace.id, noteId, Cookie, {
    complete: false,
    type: "text",
    value: "Settings value",
  });
  await page.goto("/en");

  const openWorkspaceMenu = async () => {
    const trigger = page.getByRole("button", {
      name: "Workspace actions",
    });
    if ((await trigger.getAttribute("aria-expanded")) !== "true") {
      await trigger.click();
    }
  };

  await openWorkspaceMenu();
  // Child creation updates the workspace timestamp to the current server
  // time; keep the visual baseline deterministic without changing behavior.
  await page.locator(".workspace_timestamps span").evaluateAll((elements) => {
    for (const element of elements) {
      element.textContent = "04/26/2026 at 06:49 PM (5 months ago)";
    }
  });
  await capture(page, "settings-dropdown.png");

  await page
    .getByRole("checkbox", {
      name: "Progress bar",
    })
    .click();
  await expect(page.getByRole("progressbar")).toBeVisible();

  await openWorkspaceMenu();
  await page
    .getByRole("checkbox", {
      name: "Delete notes without confirmation",
    })
    .click();

  if (testInfo.project.name.startsWith("desktop")) {
    await openWorkspaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Collapse notes on open",
      })
      .click();

    await openWorkspaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Drag mode",
      })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Drag note",
      }),
    ).toBeVisible();
  } else {
    await openWorkspaceMenu();
    await expect(
      page.getByRole("checkbox", {
        name: "Collapse notes on open",
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("checkbox", {
        name: "Drag mode",
      }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
  }

  await page.reload();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Drag note",
    }),
  ).toHaveCount(0);
  if (testInfo.project.name.startsWith("desktop")) {
    await expect(
      page.getByRole("button", {
        name: "Expand note values",
      }),
    ).toBeVisible();
  }
  await capture(page, "workspace-with-persisted-settings.png");

  await openWorkspaceMenu();
  await page
    .getByRole("checkbox", {
      name: "Progress bar",
    })
    .click();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("progressbar")).toHaveCount(0);

  const note = page
    .getByRole("heading", {
      name: "Settings note",
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Delete note",
    })
    .click();
  await expect(
    page.getByRole("alertdialog", {
      name: "Delete note",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Settings note",
    }),
  ).toHaveCount(0);
});
