import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves one of two note values to another note without list overflow", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const workspaceName = "Value move workspace";
  const workspaceId = await WorkspacesHelper.notes.createOne(Cookie, user.id);
  await WorkspacesHelper.patch(
    workspaceId,
    {
      name: workspaceName,
    },
    Cookie,
  );
  const sourceNoteId = await NotesHelper.createOne(workspaceId, Cookie, {
    name: "Value move source",
  });
  await NotesHelper.createOne(workspaceId, Cookie, {
    name: "Value move target",
  });
  await NotesValuesHelper.createOne(workspaceId, sourceNoteId, Cookie, {
    value: "Remaining value",
  });
  await NotesValuesHelper.createOne(workspaceId, sourceNoteId, Cookie, {
    value: "Moved value",
  });

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "Value move source",
    })
    .locator("xpath=ancestor::li[1]");
  if (testInfo.project.name.startsWith("mobile")) {
    await source
      .getByRole("button", {
        name: "Expand note values",
      })
      .click();
  }

  const movedValue = source.getByText("Moved value", {
    exact: true,
  });
  await movedValue
    .locator("xpath=ancestor::li[1]")
    .getByRole("button", {
      name: "Note value actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Move to…",
    })
    .click();
  await page
    .getByRole("button", {
      name: `Current: ${workspaceName}`,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Value move target",
    })
    .click();

  await expect(page.getByText("Note value moved")).toBeVisible();
  await expect(movedValue).toHaveCount(0);
  await expect(
    source.getByText("Remaining value", {
      exact: true,
    }),
  ).toBeVisible();

  const target = page
    .getByRole("heading", {
      name: "Value move target",
    })
    .locator("xpath=ancestor::li[1]");
  if (testInfo.project.name.startsWith("mobile")) {
    await target
      .getByRole("button", {
        name: "Expand note values",
      })
      .click();
  }
  await expect(
    target.getByText("Moved value", {
      exact: true,
    }),
  ).toBeVisible();

  const sizes = await Promise.all(
    [
      source,
      target,
    ].map((note) =>
      note.locator("ul").evaluate((element) => ({
        contentHeight: element.scrollHeight,
        visibleHeight: element.clientHeight,
      })),
    ),
  );
  for (const size of sizes) {
    expect(size.contentHeight).toBe(size.visibleHeight);
  }
});
