import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const CREATE_ROUTE_REGEX = /\/en\/create\?type=notes$/;
const HOME_ROUTE_REGEX = /\/en\/?$/;

test(
  "moves a note while creating a notes space",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceCreationTutorial: true,
    });
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          name: "New move source",
        }),
      ],
      Cookie,
    );
    const sourceSpace = data.success[0];
    if (!sourceSpace) {
      throw new Error("Source space not created");
    }

    const sourceNoteId = await NotesHelper.createOne(sourceSpace.id, Cookie, {
      canBeComplete: true,
      name: "Note for created target",
    });
    await NoteItemsHelper.createOne(sourceSpace.id, sourceNoteId, Cookie, {
      complete: true,
      value: "Moved creation item",
    });

    await page.goto("/en");
    const sourceNote = page
      .getByRole("heading", {
        name: "Note for created target",
      })
      .locator("xpath=ancestor::li[1]");
    await sourceNote
      .getByRole("button", {
        name: "Note actions",
      })
      .click();
    await page
      .getByRole("button", {
        name: "Move to…",
      })
      .click();
    await expect(page.locator('[data-action-log="note.move"]')).toHaveCount(0);
    await page
      .getByRole("button", {
        exact: true,
        name: "Create",
      })
      .click();
    await expect(page).toHaveURL(CREATE_ROUTE_REGEX);

    const typeSelect = page.getByRole("combobox", {
      name: "Type",
    });
    await expect(typeSelect).toContainText("Notes");
    await expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");
    await page.getByLabel("Name").fill("Created move target");
    await page.getByLabel("Description").fill("Created before moving a note");
    await page
      .getByRole("button", {
        name: "Create",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(HOME_ROUTE_REGEX);
    await expect(page.getByText("Note moved")).toBeVisible();
    const movedNote = page
      .getByRole("heading", {
        name: "Note for created target",
      })
      .locator("xpath=ancestor::li[1]");
    await expect(movedNote).toBeVisible();

    await page.reload();
    if (testInfo.project.name.startsWith("mobile")) {
      await page
        .getByRole("combobox", {
          name: "Spaces",
        })
        .click();
      await page
        .getByRole("option", {
          name: "Created move target",
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name: "Created move target",
        })
        .click();
    }
    const expand = movedNote.getByRole("button", {
      name: "Expand note items",
    });
    if (await expand.isVisible()) {
      await expand.click();
    }
    await expect(
      movedNote.getByRole("checkbox", {
        name: "Moved creation item",
      }),
    ).toBeChecked();
  },
);
