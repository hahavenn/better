import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import {
  openSettingsDropdown,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("saves an own note palette, rolls back errors and returns to the changing application theme", {
  tag: [
    "@space/notes",
    "@settings",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    themePalette: "blue",
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Note colors",
    description: "Palette visual review",
  });
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Palette note",
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const heading = page.getByRole("heading", {
    name: "Palette note",
    exact: true,
  });
  const note = heading.locator("xpath=ancestor::li[1]");
  const header = heading.locator("xpath=parent::header");
  const menu = note.getByRole("button", {
    name: "Note actions",
    exact: true,
  });
  const panel = note.locator("[data-context-overlay]");
  const expectedBlue = await colors(page, {
    fill: "--plt-blue-bg-default",
    text: "--plt-blue-text-default",
    border: "--plt-blue-border-default",
  });
  await expect(header).toHaveCSS("background-color", expectedBlue.fill);
  await expect(heading).toHaveCSS("color", expectedBlue.text);
  await expect(note).toHaveCSS("border-top-color", expectedBlue.border);
  await openSettingsDropdown(menu);
  await panel
    .getByRole("button", {
      name: "Color",
      exact: true,
    })
    .click();
  const grid = panel.getByRole("group", {
    name: "Palettes",
    exact: true,
  });
  const inherit = panel.getByRole("button", {
    name: "Theme color",
    exact: true,
  });
  await expect(inherit).toBeFocused();
  await expect(inherit).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(async () => {
      const panelBox = await panel.boundingBox();
      const gridBox = await grid.boundingBox();
      const decoration = await panel.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          Number.parseFloat(style.paddingLeft) +
          Number.parseFloat(style.paddingRight) +
          Number.parseFloat(style.borderLeftWidth) +
          Number.parseFloat(style.borderRightWidth)
        );
      });
      return panelBox && gridBox
        ? Math.abs(panelBox.width - gridBox.width - decoration)
        : Number.POSITIVE_INFINITY;
    })
    .toBeLessThan(1);
  await expect(grid).toBeVisible();
  await capture(page, "note-palette-inherited.png", {
    fullPage: false,
  });

  const patchPattern = `**/api/spaces/${spaceId}/notes/${noteId}`;
  await page.route(patchPattern, (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        statusCode: 500,
        message: "Save failed",
      }),
    }),
  );
  await panel
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  await expect(menu).toHaveAttribute("aria-busy", "false");
  await expect(header).toHaveCSS("background-color", expectedBlue.fill);
  expect(
    (await SpacesHelper.getById(Cookie, spaceId)).space.values.find(
      (entry) => entry.id === noteId,
    )?.palette,
  ).toBeNull();
  await page.unroute(patchPattern);
  await openSettingsDropdown(menu);
  await panel
    .getByRole("button", {
      name: "Color",
      exact: true,
    })
    .click();
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "PATCH" &&
      response.url().endsWith(`/notes/${noteId}`),
  );
  await panel
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  expect((await saved).status()).toBe(204);
  const forest = await colors(page, {
    fill: "--plt-forest-bg-default",
    text: "--plt-forest-text-default",
  });
  await expect(header).toHaveCSS("background-color", forest.fill);
  await expect(heading).toHaveCSS("color", forest.text);
  expect(
    (await SpacesHelper.getById(Cookie, spaceId)).space.values.find(
      (entry) => entry.id === noteId,
    )?.palette,
  ).toBe("forest");
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(header).toHaveCSS("background-color", forest.fill);
  await capture(page, "note-palette-fixed.png", {
    fullPage: false,
  });

  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const themePicker = page.getByRole("dialog", {
    name: "Theme color",
    exact: true,
  });
  await openSettingsDropdown(
    page.getByRole("button", {
      name: "Choose theme color: Blue",
      exact: true,
    }),
  );
  await themePicker
    .getByRole("button", {
      name: "Red",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Choose theme color: Red",
      exact: true,
    }),
  ).toBeEnabled();
  await page
    .getByRole("link", {
      name: "Go to main page",
      exact: true,
    })
    .click();
  await expect(header).toHaveCSS("background-color", forest.fill);
  await openSettingsDropdown(menu);
  await panel
    .getByRole("button", {
      name: "Color",
      exact: true,
    })
    .click();
  await expect(
    panel.getByRole("button", {
      name: "Forest",
      exact: true,
    }),
  ).toBeFocused();
  await inherit.click();
  const red = await colors(page, {
    fill: "--plt-red-bg-default",
    text: "--plt-red-text-default",
  });
  await expect(header).toHaveCSS("background-color", red.fill);
  await expect(heading).toHaveCSS("color", red.text);
  await expect
    .poll(
      async () =>
        (await SpacesHelper.getById(Cookie, spaceId)).space.values.find(
          (entry) => entry.id === noteId,
        )?.palette,
    )
    .toBeNull();
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(header).toHaveCSS("background-color", red.fill);
  const duplicate = await NotesHelper.duplicate(spaceId, noteId, Cookie);
  expect(duplicate.body?.palette).toBeNull();
});
