import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "moves a note item while creating a space",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceCreationTutorial: true,
    });
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    await SpacesHelper.patch(
      spaceId,
      {
        name: "New item move source",
      },
      Cookie,
    );
    const noteId = await NotesHelper.createOne(spaceId, Cookie, {
      name: "New item move note",
    });
    await NoteItemsHelper.createOne(spaceId, noteId, Cookie, {
      value: "Moved into created space",
    });

    await page.goto("/en");
    const source = page
      .getByRole("heading", {
        name: "New item move note",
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
    await page
      .getByRole("button", {
        exact: true,
        name: "Create",
      })
      .click();

    await page.getByLabel("Name").fill("Created item move target");
    await page
      .getByRole("button", {
        name: "Create",
        exact: true,
      })
      .click();

    await expect(page.getByText("Note item moved")).toBeVisible();
    const targetNote = page
      .getByRole("list", {
        name: "Notes",
      })
      .locator(":scope > li")
      .first();
    const targetExpand = targetNote.getByRole("button", {
      name: "Expand note items",
    });
    if (await targetExpand.isVisible()) {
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
          name: "Created item move target",
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name: "Created item move target",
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
      name: "Expand note items",
    });
    if (await reloadedTargetExpand.isVisible()) {
      await reloadedTargetExpand.click();
    }
    await expect(
      reloadedTargetNote.getByText("Moved into created space", {
        exact: true,
      }),
    ).toBeVisible();
  },
);
