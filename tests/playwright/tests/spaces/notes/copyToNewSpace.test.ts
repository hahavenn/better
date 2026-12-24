import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_ROUTE_REGEX = /\/en\/?\?space=[\da-f-]+$/;

test("copies a note while creating a notes space", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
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

  const openCopyCreation = async () => {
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
    await expect(page.locator('[data-action-log="note.copy"]')).toHaveCount(0);
    await page
      .getByRole("dialog")
      .getByRole("button", {
        exact: true,
        name: "Create space",
      })
      .click();
    await expect(
      page.getByRole("dialog", {
        name: "Create your space",
      }),
    ).toBeVisible();
  };

  await page.goto("/en");
  await openCopyCreation();
  const typeSelect = page.getByRole("combobox", {
    name: "Type",
  });
  await expect(typeSelect).toContainText("Notes");
  await expect(typeSelect).toHaveAttribute("aria-disabled", "true");

  await page.reload();
  await waitForNuxtHydration(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("space") === sourceSpaceId,
  );
  await openCopyCreation();
  await page
    .getByRole("dialog")
    .getByLabel("Name", {
      exact: true,
    })
    .fill("Created copy space");
  await page
    .getByRole("dialog")
    .getByLabel("Description", {
      exact: true,
    })
    .fill("Created from note copy");
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "Created copy space",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  const copiedNote = page
    .getByRole("heading", {
      name: "Note for new space",
    })
    .locator("xpath=ancestor::li[1]");
  await expect(copiedNote).toBeVisible();

  await page.reload();
  await expect(copiedNote).toBeVisible();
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
});
