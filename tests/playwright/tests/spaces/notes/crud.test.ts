import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("creates, edits, completes, reloads, and deletes a note", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        description: "Notes lifecycle description",
        name: "Notes lifecycle",
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: true,
        },
      }),
    ],
    Cookie,
  );
  await page.goto("/en");

  await page
    .getByRole("button", {
      name: "Add note",
    })
    .click();
  await page.getByLabel("New note name").fill("Initial note");
  await page.getByLabel("New note name").press("Enter");
  await expect(
    page.getByRole("heading", {
      name: "Initial note",
    }),
  ).toBeVisible();

  let note = page
    .getByRole("heading", {
      name: "Initial note",
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  const checklist = page.getByRole("checkbox", {
    name: "Checklist",
  });
  await expect(checklist).toBeChecked();
  await page.keyboard.press("Tab");
  const editNameButton = page.getByRole("button", {
    name: "Edit name",
  });
  await expect(editNameButton).toBeFocused();
  await expect(editNameButton).toHaveCSS("outline-offset", "-2px");
  await page.keyboard.press("Escape");

  await note
    .getByRole("button", {
      name: "Add note item",
    })
    .click();
  const itemInput = note.getByLabel("Enter new note item");
  await itemInput.fill("First item");
  await itemInput.press("Enter");
  await expect(
    note.getByRole("checkbox", {
      name: "First item",
    }),
  ).toBeVisible();
  await itemInput.fill("Second item");
  await itemInput.press("Enter");
  await expect(
    note.getByRole("checkbox", {
      name: "Second item",
    }),
  ).toBeVisible();
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);
  await itemInput.press("Escape");
  await expect(itemInput).toBeHidden();

  await note
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  await editNameButton.click();
  const noteNameInput = page.getByRole("textbox");
  await noteNameInput.fill("Renamed note");
  await noteNameInput.press("Enter");
  await expect(
    page.getByRole("heading", {
      name: "Renamed note",
    }),
  ).toBeVisible();

  note = page
    .getByRole("heading", {
      name: "Renamed note",
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("checkbox", {
      name: "First item",
    })
    .click();
  await expect(
    note.getByRole("checkbox", {
      name: "First item",
    }),
  ).toBeChecked();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "50.00",
  );
  await capture(page, "space-with-completed-note.png");

  await page.reload();
  const reloadedNoteHeading = page.getByRole("heading", {
    name: "Renamed note",
  });
  await expect(reloadedNoteHeading).toBeVisible();
  note = reloadedNoteHeading.locator("xpath=ancestor::li[1]");
  const expand = note.getByRole("button", {
    name: "Expand note items",
  });
  if (await expand.isVisible()) {
    await expand.click();
  }
  await expect(
    note.getByRole("checkbox", {
      name: "First item",
    }),
  ).toBeChecked();
  await expect(
    note.getByText("Second item", {
      exact: true,
    }),
  ).toBeVisible();

  const secondItem = note
    .getByText("Second item", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await secondItem.hover();
  await secondItem
    .getByRole("button", {
      name: "Note item actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  const noteItemInput = page.getByRole("textbox");
  await noteItemInput.fill("Edited item");
  await noteItemInput.press("Enter");
  await expect(
    note.getByText("Edited item", {
      exact: true,
    }),
  ).toBeVisible();

  const editedItem = note
    .getByText("Edited item", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await editedItem.hover();
  await editedItem
    .getByRole("button", {
      name: "Delete note item",
      exact: true,
    })
    .click();
  const itemDialog = page.getByRole("alertdialog", {
    name: "Delete note item",
  });
  await capture(page, "note-item-confirmation-dialog.png");
  await itemDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();
  await expect(
    note.getByText("Edited item", {
      exact: true,
    }),
  ).toHaveCount(0);

  await note
    .getByRole("button", {
      name: "Note actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Delete note",
    })
    .click();
  const noteDialog = page.getByRole("alertdialog", {
    name: "Delete note",
  });
  await noteDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Renamed note",
    }),
  ).toHaveCount(0);
});
