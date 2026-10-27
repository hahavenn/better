import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("creates, edits, completes, reloads, and deletes a note", async ({
  authenticated,
}) => {
  const { Cookie, page, user } = authenticated;
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        description: "Notes lifecycle description",
        name: "Notes lifecycle",
        settings: {
          defaultExpanded: true,
          deleteNoteValuesWithoutConfirm: false,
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
      name: "Add note value",
    })
    .click();
  const valueInput = note.getByLabel("Enter new note value");
  await valueInput.fill("First value");
  await valueInput.press("Enter");
  await expect(
    note.getByRole("checkbox", {
      name: "First value",
    }),
  ).toBeVisible();
  await valueInput.fill("Second value");
  await valueInput.press("Enter");
  await expect(
    note.getByRole("checkbox", {
      name: "Second value",
    }),
  ).toBeVisible();
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);
  await valueInput.press("Escape");
  await expect(valueInput).toBeHidden();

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
      name: "First value",
    })
    .click();
  await expect(
    note.getByRole("checkbox", {
      name: "First value",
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
    name: "Expand note values",
  });
  if (await expand.isVisible()) {
    await expand.click();
  }
  await expect(
    note.getByRole("checkbox", {
      name: "First value",
    }),
  ).toBeChecked();
  await expect(
    note.getByText("Second value", {
      exact: true,
    }),
  ).toBeVisible();

  const secondValue = note
    .getByText("Second value", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await secondValue
    .getByRole("button", {
      name: "Note value actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  const noteValueInput = page.getByRole("textbox");
  await noteValueInput.fill("Edited value");
  await noteValueInput.press("Enter");
  await expect(
    note.getByText("Edited value", {
      exact: true,
    }),
  ).toBeVisible();

  const editedValue = note
    .getByText("Edited value", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await editedValue
    .getByRole("button", {
      name: "Note value actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Delete",
      exact: true,
    })
    .click();
  const valueDialog = page.getByRole("alertdialog", {
    name: "Delete note value",
  });
  await capture(page, "note-value-confirmation-dialog.png");
  await valueDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();
  await expect(
    note.getByText("Edited value", {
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
