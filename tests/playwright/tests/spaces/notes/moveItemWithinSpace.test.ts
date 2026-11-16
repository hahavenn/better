import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("moves one of two note items to another note without list overflow", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceName = "Item move space";
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    spaceId,
    {
      name: spaceName,
    },
    Cookie,
  );
  const sourceNoteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Item move source",
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Item move target",
  });
  await NoteItemsHelper.createOne(spaceId, sourceNoteId, Cookie, {
    value: "Remaining item",
  });
  await NoteItemsHelper.createOne(spaceId, sourceNoteId, Cookie, {
    value: "Moved item",
  });

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "Item move source",
    })
    .locator("xpath=ancestor::li[1]");
  const sourceExpand = source.getByRole("button", {
    name: "Expand note items",
  });
  if (await sourceExpand.isVisible()) {
    await sourceExpand.click();
  }

  const movedItem = source.getByText("Moved item", {
    exact: true,
  });
  const movedItemRow = movedItem.locator("xpath=ancestor::li[1]");
  await movedItemRow.hover();
  await movedItemRow
    .getByRole("button", {
      name: "Note item actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Move to…",
    })
    .click();
  await page
    .getByRole("button", {
      name: `Current: ${spaceName}`,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Item move target",
    })
    .click();

  await expect(page.getByText("Note item moved")).toBeVisible();
  await expect(movedItem).toHaveCount(0);
  await expect(
    source.getByText("Remaining item", {
      exact: true,
    }),
  ).toBeVisible();

  const target = page
    .getByRole("heading", {
      name: "Item move target",
    })
    .locator("xpath=ancestor::li[1]");
  const targetExpand = target.getByRole("button", {
    name: "Expand note items",
  });
  if (await targetExpand.isVisible()) {
    await targetExpand.click();
  }
  await expect(
    target.getByText("Moved item", {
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
