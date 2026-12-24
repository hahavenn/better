import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "moves a note item to a note in another space",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const sourceSpaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    const targetSpaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    await SpacesHelper.patch(
      sourceSpaceId,
      {
        name: "Item move source space",
      },
      Cookie,
    );
    await SpacesHelper.patch(
      targetSpaceId,
      {
        name: "Item move target space",
      },
      Cookie,
    );
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      name: "Item move source",
    });
    await NotesHelper.createOne(targetSpaceId, Cookie, {
      name: "Item move target",
    });
    await NoteItemsHelper.createOne(sourceSpaceId, sourceNoteId, Cookie, {
      value: "Moved single item",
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
    const itemActions = source.getByRole("button", {
      name: "Note item actions",
    });
    await itemActions.locator("xpath=ancestor::li[1]").hover();
    await itemActions.click();
    await page
      .getByRole("button", {
        name: "Move to…",
      })
      .click();
    const panel = page.getByRole("dialog");
    const destination = panel.getByRole("combobox", {
      name: "Move to:",
    });
    await expect(
      panel.getByRole("button", {
        name: "Create space",
        exact: true,
      }),
    ).toBeVisible();
    await destination.click();
    await page
      .getByRole("option", {
        name: "Item move target space",
        exact: true,
      })
      .click();
    await panel
      .getByRole("combobox", {
        name: "Note",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("option", {
        name: "Item move source",
        exact: true,
      }),
    ).toHaveCount(0);
    await page
      .getByRole("option", {
        name: "Item move target",
        exact: true,
      })
      .click();
    const confirm = panel.getByRole("button", {
      name: "Confirm",
      exact: true,
    });
    await confirm.click();
    await expect(page.getByText("Note item moved")).toBeVisible();
    await expect(
      source.getByText("Moved single item", {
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
          name: "Item move target space",
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name: "Item move target space",
        })
        .click();
    }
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
      target.getByText("Moved single item", {
        exact: true,
      }),
    ).toBeVisible();
  },
);
