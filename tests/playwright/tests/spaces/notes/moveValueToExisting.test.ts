import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves a note value to a note in another space", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    sourceSpaceId,
    {
      name: "Value move source space",
    },
    Cookie,
  );
  await SpacesHelper.patch(
    targetSpaceId,
    {
      name: "Value move target space",
    },
    Cookie,
  );
  const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
    name: "Value move source",
  });
  await NotesHelper.createOne(targetSpaceId, Cookie, {
    name: "Value move target",
  });
  await NotesValuesHelper.createOne(sourceSpaceId, sourceNoteId, Cookie, {
    value: "Moved single value",
  });

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "Value move source",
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
      name: "Value move target space",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Value move target",
    })
    .click();

  await expect(page.getByText("Note value moved")).toBeVisible();
  await expect(
    source.getByText("Moved single value", {
      exact: true,
    }),
  ).toHaveCount(0);

  await page.reload();
  if (testInfo.project.name.startsWith("mobile")) {
    await page
      .getByRole("combobox", {
        name: "Spaces",
      })
      .click();
    await page
      .getByRole("option", {
        name: "Value move target space",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Value move target space",
      })
      .click();
  }
  const target = page
    .getByRole("heading", {
      name: "Value move target",
    })
    .locator("xpath=ancestor::li[1]");
  const targetExpand = target.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await targetExpand.click();
  }
  await expect(
    target.getByText("Moved single value", {
      exact: true,
    }),
  ).toBeVisible();
});
