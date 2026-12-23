import { expect } from "@playwright/test";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("uses thematic controls and scrollbars with neutral fields and fixed destructive icons", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    themePalette: "blue",
    animationsDisabled: true,
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Themed notes",
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: true,
        },
      }),
      ...Array.from(
        {
          length: 22,
        },
        (_, index) =>
          SpacesHelper.notes.createBaseData(user.id, {
            name: `Other workspace ${index + 1}`,
          }),
      ),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }
  const noteId = await NotesHelper.createOne(space.id, Cookie, {
    name: "Palette note",
    canBeComplete: true,
  });
  await NoteItemsHelper.createOne(space.id, noteId, Cookie, {
    value: "Palette item",
  });
  await NoteItemsHelper.createOne(space.id, noteId, Cookie, {
    value: "Second item",
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const expected = await colors(page, {
    fill: "--plt-blue-bg-default",
    border: "--plt-blue-border-default",
    focusFill: "--plt-blue-bg-focus",
    hover: "--plt-blue-bg-hover",
    active: "--plt-blue-bg-active",
    text: "--plt-blue-text-default",
    red: "--plt-red-text-active",
    neutral: "--plt-neutral-text-default",
    surface: "--surface-default",
    scrollbar: "--plt-blue-border-active",
    forest: "--plt-forest-bg-default",
    disabled: "--plt-blue-bg-disabled",
  });
  const mobile = (page.viewportSize()?.width ?? 0) < 768;
  const switcher = mobile
    ? page.getByRole("combobox", {
        name: "Spaces",
      })
    : page.getByRole("tablist", {
        name: "Spaces",
      });
  if (mobile) {
    await expect(switcher).toHaveCSS("background-color", expected.surface);
    await expect(switcher).toHaveCSS("border-top-color", expected.border);
    await expect(switcher.locator(".value")).toHaveCSS("color", expected.text);
    await expect(switcher.locator(".toggle_icon")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
    await switcher.click();
  } else {
    await expect(
      page.getByRole("tab", {
        name: "Other workspace 1",
        exact: true,
      }),
    ).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  const scroll = mobile
    ? page.getByRole("listbox", {
        name: "Spaces",
      })
    : switcher;
  await expect(scroll).toHaveCSS("scrollbar-width", mobile ? "thin" : "none");
  await expect(scroll).toHaveCSS(
    "scrollbar-color",
    `${expected.scrollbar} rgba(0, 0, 0, 0)`,
  );
  expect(
    await scroll.evaluate(
      (element) =>
        element.scrollHeight > element.clientHeight ||
        element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true);
  await scroll.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    element.scrollLeft = element.scrollWidth;
  });
  expect(
    await scroll.evaluate(
      (element) => element.scrollTop > 0 || element.scrollLeft > 0,
    ),
  ).toBe(true);
  if (mobile) {
    await page.keyboard.press("Escape");
  }

  const note = page
    .getByRole("heading", {
      name: "Palette note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  const add = note.getByRole("button", {
    name: "Add note item",
    exact: true,
  });
  await page.mouse.move(0, 0);
  await expect(add).toHaveCSS("background-color", expected.fill);
  await expect(add).toHaveCSS("border-top-color", expected.border);
  await expect(add.locator("svg")).toHaveCSS("fill", expected.text);
  await add.hover();
  await expect(add).toHaveCSS("background-color", expected.hover);
  await page.mouse.down();
  await expect(add).toHaveCSS("background-color", expected.active);
  await page.mouse.up();
  const input = note.getByLabel("Enter new note item");
  await expect(input.locator("..")).toHaveCSS(
    "background-color",
    expected.surface,
  );
  await expect(input).toHaveCSS("color", expected.neutral);
  await page.mouse.move(0, 0);
  const inputWrapper = input.locator("..");
  await expect(inputWrapper).toHaveCSS("border-top-color", expected.focusFill);
  await expect(inputWrapper.locator("button")).toHaveCSS(
    "background-color",
    expected.focusFill,
  );
  let finishCreate: (() => void) | undefined;
  const createReady = new Promise<void>((resolve) => {
    finishCreate = resolve;
  });
  await page.route(
    NOTE_ITEMS_ENDPOINTS.CREATE(space.id, noteId),
    async (route) => {
      await createReady;
      await route.continue();
    },
  );
  await input.fill("Created in themed field");
  await input.press("Enter");
  try {
    await expect(inputWrapper).toHaveAttribute("aria-busy", "true");
    await expect(inputWrapper.locator("button")).toBeDisabled();
    await expect(inputWrapper).toHaveCSS("border-top-color", expected.disabled);
    await expect(inputWrapper.locator("button")).toHaveCSS(
      "background-color",
      expected.disabled,
    );
  } finally {
    finishCreate?.();
  }
  await expect(
    note.getByRole("checkbox", {
      name: "Created in themed field",
      exact: true,
    }),
  ).toBeVisible();
  await input.press("Escape");
  await expect(page.getByRole("progressbar").locator(".progress")).toHaveCSS(
    "background-color",
    expected.forest,
  );
  const trash = note
    .getByRole("button", {
      name: "Delete note item",
      exact: true,
    })
    .first();
  await expect(trash.locator("svg")).toHaveCSS("fill", expected.red);
  await trash.hover();
  await expect(trash.locator("svg")).toHaveCSS("fill", expected.red);

  const menu = note.getByRole("button", {
    name: "Note actions",
    exact: true,
  });
  await menu.click();
  const panel = page.locator(
    `[id="${await menu.getAttribute("aria-controls")}"]`,
  );
  await page.mouse.move(0, 0);
  await expect(panel).toHaveCSS("border-top-width", "2px");
  await expect(panel).toHaveCSS("border-top-color", expected.border);
  const edit = panel.getByRole("button", {
    name: "Edit name",
    exact: true,
  });
  await expect(edit).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(edit).toHaveCSS("color", expected.text);
  await expect(panel.locator(".ui_divider")).toHaveCSS(
    "background-color",
    expected.border,
  );
  const checkbox = panel.getByRole("checkbox");
  await expect(checkbox.locator(".label")).toHaveCSS("color", expected.text);
  await expect(checkbox.locator(".box")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await edit.click();
  const editor = page.getByRole("textbox");
  await expect(editor).toHaveJSProperty("tagName", "H3");
  await expect(editor).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(editor).toHaveCSS("border-top-width", "0px");
  await expect(editor).toHaveCSS("outline-style", "none");
  await expect(editor).toHaveCSS("color", expected.text);
  await editor.press("Escape");
  const spaceMenu = page.getByRole("button", {
    name: "Space actions",
    exact: true,
  });
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await spaceMenu.click();
    await page
      .getByRole("checkbox", {
        name: "Drag mode",
        exact: true,
      })
      .click();
    await expect(spaceMenu).toHaveAttribute("aria-expanded", "false");
    const handle = page.getByRole("button", {
      name: "Drag note",
      exact: true,
    });
    await page.mouse.move(0, 0);
    await expect(handle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(handle.locator("..")).toHaveCSS(
      "background-color",
      expected.fill,
    );
    await expect(handle).toHaveCSS("border-top-color", expected.border);
    await expect(handle.locator("svg")).toHaveCSS("fill", expected.text);
  }
  await spaceMenu.click();
  await page
    .getByRole("button", {
      name: "Select all",
      exact: true,
    })
    .click();
  const selected = page.getByRole("button", {
    name: "Selected — 1",
    exact: true,
  });
  await page.mouse.move(0, 0);
  await expect(selected).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(selected).toHaveCSS("color", expected.text);
  const indicator = page.locator("[data-context-bar] > [aria-busy]");
  await expect(indicator.locator(".ui_divider")).toHaveCSS(
    "background-color",
    expected.border,
  );
  expect(
    await indicator.evaluate(
      (element) => getComputedStyle(element, "::after").backgroundImage,
    ),
  ).toContain("conic-gradient");
  await selected.click();
  const actions = page.locator(
    `[id="${await selected.getAttribute("aria-controls")}"]`,
  );
  const duplicate = actions.getByRole("button", {
    name: "Duplicate",
    exact: true,
  });
  await page.mouse.move(0, 0);
  await expect(duplicate).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(duplicate).toHaveCSS("color", expected.text);
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", {
      name: "Clear selection",
      exact: true,
    })
    .click();
  await expect(selected).toHaveCount(0);
});
