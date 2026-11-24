import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("selects, duplicates and deletes notes", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Selection space",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }

  await NotesHelper.createOne(space.id, Cookie, {
    name: "First selectable note",
  });
  await NotesHelper.createOne(space.id, Cookie, {
    name: "Second selectable note",
  });
  await page.goto("/en");

  const firstSelection = page.getByRole("checkbox", {
    name: "Select note First selectable note",
  });
  const secondSelection = page.getByRole("checkbox", {
    name: "Select note Second selectable note",
  });
  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select",
    })
    .click();

  await expect(
    page.getByText("Selected — 0", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(firstSelection).toBeVisible();
  await expect(secondSelection).toBeVisible();

  const firstNote = page
    .getByRole("heading", {
      name: "First selectable note",
    })
    .locator("xpath=ancestor::li[1]");
  await firstNote.click({
    position: {
      x: 120,
      y: 50,
    },
  });

  await expect(firstSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toBeVisible();

  await secondSelection.click();
  await expect(secondSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toBeVisible();

  await firstNote.click({
    position: {
      x: 120,
      y: 50,
    },
  });
  await expect(firstSelection).not.toBeChecked();
  await firstSelection.click();
  await firstSelection.click();
  await page.mouse.move(0, 0);
  await expect(firstSelection).not.toBeChecked();
  await expect(firstSelection.locator(".box")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(firstSelection).toBeFocused();
  await expect(firstSelection).toHaveCSS("outline-style", "solid");

  await expect(
    page.getByText("Selected — 1", {
      exact: true,
    }),
  ).toBeVisible();

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  const disabledSelect = page.getByRole("button", {
    exact: true,
    name: "Select",
  });
  await expect(disabledSelect).toBeDisabled();
  const disabledSelectColors = await disabledSelect.evaluate((button) => ({
    button: getComputedStyle(button).color,
    icon: getComputedStyle(button.querySelector("svg") as SVGElement).fill,
    text: getComputedStyle(button.querySelector(".content") as HTMLElement)
      .color,
  }));
  expect(disabledSelectColors.text).toBe(disabledSelectColors.button);
  expect(disabledSelectColors.icon).toBe(disabledSelectColors.button);
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all",
    })
    .click();

  await expect(firstSelection).toBeChecked();
  await expect(secondSelection).toBeChecked();
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toBeVisible();

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page.locator('[data-action-log="note.selection.clearAll"]').click();

  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);
  await expect(
    page.getByText("Selected — 0", {
      exact: true,
    }),
  ).toHaveCount(0);

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Selected — 2",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Duplicate selected",
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "First selectable note",
    }),
  ).toHaveCount(2);
  await expect(
    page.getByRole("heading", {
      name: "Second selectable note",
    }),
  ).toHaveCount(2);
  expect(
    await page
      .getByRole("heading", {
        level: 3,
      })
      .allTextContents(),
  ).toEqual([
    "First selectable note",
    "First selectable note",
    "Second selectable note",
    "Second selectable note",
  ]);
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toHaveCount(0);

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Select all",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Selected — 4",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Delete selected",
    })
    .click();

  const confirmation = page.getByRole("alertdialog", {
    name: "Delete selected notes",
  });
  await expect(confirmation).toContainText("Delete selected notes (4)?");
  await confirmation
    .getByRole("button", {
      exact: true,
      name: "Delete",
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "First selectable note",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Second selectable note",
    }),
  ).toHaveCount(0);
  await expect(firstSelection).toHaveCount(0);
  await expect(secondSelection).toHaveCount(0);
  await expect(
    page.getByText("Selected — 2", {
      exact: true,
    }),
  ).toHaveCount(0);
});
