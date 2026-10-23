import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves a note value while creating a space", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    spaceId,
    {
      name: "New value move source",
    },
    Cookie,
  );
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "New value move note",
  });
  await NotesValuesHelper.createOne(spaceId, noteId, Cookie, {
    value: "Moved into created space",
  });

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "New value move note",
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
      name: "Move to…",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Create",
    })
    .click();

  await page.getByLabel("Name").fill("Created value move target");
  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  await expect(page.getByText("Note value moved")).toBeVisible();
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
    targetNote.getByText("Moved into created space", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  if (testInfo.project.name.startsWith("mobile")) {
    await page
      .getByRole("combobox", {
        name: "Spaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Created value move target",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Created value move target",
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
    reloadedTargetNote.getByText("Moved into created space", {
      exact: true,
    }),
  ).toBeVisible();
});
