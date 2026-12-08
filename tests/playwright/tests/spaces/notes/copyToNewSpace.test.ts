import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const CREATE_ROUTE_REGEX = /\/en\/create\?type=notes$/;
const HOME_ROUTE_REGEX = /\/en\/?$/;

test(
  "copies a note while creating a notes space",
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
          name: "Source space",
        }),
      ],
      Cookie,
    );
    const sourceSpace = data.success[0];
    if (!sourceSpace) {
      throw new Error("Source space not created");
    }
    const sourceSpaceId = sourceSpace.id;
    const sourceNoteId = await NotesHelper.createOne(sourceSpaceId, Cookie, {
      canBeComplete: true,
      name: "Note for new space",
    });
    await NoteItemsHelper.createOne(sourceSpaceId, sourceNoteId, Cookie, {
      complete: true,
      value: "Copied creation item",
    });

    const openCopyCreation = async (targetCount: number) => {
      const note = page
        .getByRole("heading", {
          name: "Note for new space",
        })
        .locator("xpath=ancestor::li[1]");
      await note
        .getByRole("button", {
          name: "Note actions",
        })
        .click();
      await page
        .getByRole("button", {
          name: "Copy to…",
        })
        .click();
      await expect(page.locator('[data-action-log="note.copy"]')).toHaveCount(
        targetCount,
      );
      await page
        .getByRole("button", {
          exact: true,
          name: "Create",
        })
        .click();
      await expect(page).toHaveURL(CREATE_ROUTE_REGEX);
    };

    await page.goto("/en");
    await openCopyCreation(0);
    const typeSelect = page.getByRole("combobox", {
      name: "Type",
    });
    await expect(typeSelect).toContainText("Notes");
    await expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");

    await page.reload();
    await waitForNuxtHydration(page);
    await expect(typeSelect).toContainText("Notes");
    await expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");
    await page.getByLabel("Name").fill("Space after refresh");
    await page.getByLabel("Description").fill("Created without the snapshot");
    await page
      .getByRole("button", {
        name: "Create",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(HOME_ROUTE_REGEX);
    await expect(
      page.getByRole("heading", {
        name: "Note for new space",
      }),
    ).toHaveCount(0);

    if (testInfo.project.name.startsWith("mobile")) {
      await page
        .getByRole("combobox", {
          name: "Spaces",
        })
        .click();
      await page
        .getByRole("option", {
          name: "Source space",
        })
        .click();
    } else {
      await page
        .getByRole("tab", {
          name: "Source space",
        })
        .click();
    }

    await openCopyCreation(1);
    await page.getByLabel("Name").fill("Created copy space");
    await page.getByLabel("Description").fill("Created from note copy");
    await page
      .getByRole("button", {
        name: "Create",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(HOME_ROUTE_REGEX);
    const copiedNote = page
      .getByRole("heading", {
        name: "Note for new space",
      })
      .locator("xpath=ancestor::li[1]");
    await expect(copiedNote).toBeVisible();

    await page.reload();
    const expand = copiedNote.getByRole("button", {
      name: "Expand note items",
    });
    if (await expand.isVisible()) {
      await expand.click();
    }
    await expect(
      copiedNote.getByRole("checkbox", {
        name: "Copied creation item",
      }),
    ).toBeChecked();
  },
);
