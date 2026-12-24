import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "moves a note to an existing notes space",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Move source space",
        }),
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Move target space",
        }),
      ],
      Cookie,
    );
    const [sourceSpace, targetSpace] = data.success;
    if (!(sourceSpace && targetSpace)) {
      throw new Error("Spaces not created");
    }

    await NotesHelper.createOne(targetSpace.id, Cookie, {
      name: "Existing target note",
    });
    const sourceNoteId = await NotesHelper.createOne(sourceSpace.id, Cookie, {
      canBeComplete: true,
      name: "Note to move",
    });
    await NoteItemsHelper.createOne(sourceSpace.id, sourceNoteId, Cookie, {
      complete: true,
      value: "Completed moved item",
    });
    await NoteItemsHelper.createOne(sourceSpace.id, sourceNoteId, Cookie, {
      complete: false,
      value: "Pending moved item",
    });

    await page.goto("/en");
    const sourceNote = page
      .getByRole("heading", {
        name: "Note to move",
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
    await expect(panel.getByRole("option")).toHaveText([
      "Move target space",
    ]);
    await page
      .getByRole("option", {
        name: "Move target space",
      })
      .click();
    const confirm = panel.getByRole("button", {
      name: "Confirm",
      exact: true,
    });
    await confirm.click();
    await expect(page.getByText("Note moved")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Note to move",
      }),
    ).toHaveCount(0);

    const selectTarget = async () => {
      if (testInfo.project.name.startsWith("mobile")) {
        await page
          .getByRole("combobox", {
            name: "Spaces",
          })
          .click();
        await page
          .getByRole("option", {
            name: "Move target space",
          })
          .click();
      } else {
        await page
          .getByRole("tab", {
            name: "Move target space",
          })
          .click();
      }
    };

    await selectTarget();

    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "Note to move",
      "Existing target note",
    ]);
    await page.reload();
    await selectTarget();

    const movedNote = page
      .getByRole("heading", {
        name: "Note to move",
      })
      .locator("xpath=ancestor::li[1]");
    const expand = movedNote.getByRole("button", {
      name: "Expand note items",
    });
    if (await expand.isVisible()) {
      await expand.click();
    }
    await expect(
      movedNote.getByRole("checkbox", {
        name: "Completed moved item",
      }),
    ).toBeChecked();
    await expect(
      movedNote.getByText("Pending moved item", {
        exact: true,
      }),
    ).toBeVisible();
  },
);
