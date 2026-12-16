import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps palette-filled header controls at the upper right and addition at the bottom", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const items = Array.from(
    {
      length: 16,
    },
    (_, index) => ({
      ...NoteItemsHelper.createBaseData(null, {
        value: `Item ${index + 1}`,
      }),
      noteId: null,
    }),
  );
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        description: "Note menu layout",
        name: "Note controls",
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: false,
        },
        values: [
          {
            ...NotesHelper.createBaseData(null, {
              name: "Populated note",
              items,
            }),
            items,
            spaceId: null,
          },
          {
            ...NotesHelper.createBaseData(null, {
              name: "Empty note",
            }),
            items: [],
            spaceId: null,
          },
        ],
      }),
    ],
    Cookie,
  );
  await page.goto("/en");

  const note = page
    .getByRole("heading", {
      name: "Populated note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await expect(note).toHaveCSS("border-width", "1px");
  await expect(note).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  const menu = note.getByRole("button", {
    name: "Note actions",
    exact: true,
  });
  const collapse = note.getByRole("button", {
    name: "Collapse note items",
  });
  const add = note.getByRole("button", {
    name: "Add note item",
    exact: true,
  });
  const itemsList = note.getByRole("list");
  await expect
    .poll(() =>
      itemsList.evaluate((element) => ({
        horizontalOverflow: element.scrollWidth - element.clientWidth,
        verticalOverflow: element.scrollHeight - element.clientHeight,
      })),
    )
    .toEqual({
      horizontalOverflow: 0,
      verticalOverflow: 0,
    });
  const rows = itemsList.getByRole("listitem");
  const firstRow = await rows.nth(0).boundingBox();
  const secondRow = await rows.nth(1).boundingBox();
  if (!(firstRow && secondRow)) {
    throw new Error("Text note items must be measurable");
  }
  expect(secondRow.y - firstRow.y - firstRow.height).toBeCloseTo(6, 0);
  await menu.scrollIntoViewIfNeeded();

  const menuBox = await menu.boundingBox();
  const collapseBox = await collapse.boundingBox();
  const addBox = await add.boundingBox();
  const noteBox = await note.boundingBox();
  if (!(menuBox && collapseBox && addBox && noteBox)) {
    throw new Error("Note controls must be visible");
  }
  expect(menuBox.x).toBeGreaterThan(collapseBox.x + collapseBox.width);
  expect(menuBox.y).toBeCloseTo(collapseBox.y, 0);
  expect(menuBox.width).toBeCloseTo(collapseBox.width, 0);
  expect(menuBox.height).toBe(collapseBox.height);
  expect(menuBox.x + menuBox.width).toBeCloseTo(addBox.x + addBox.width, 0);
  expect(addBox.x).toBeCloseTo(noteBox.x + 11, 0);
  expect(addBox.width).toBeCloseTo(noteBox.width - 22, 0);
  expect(menuBox.y + menuBox.height).toBeLessThan(firstRow.y);
  expect(addBox.y).toBeGreaterThan(firstRow.y + firstRow.height);
  await page.mouse.move(0, 0);
  const expected = await colors(page, {
    fill: "--plt-neutral-bg-default",
  });
  await Promise.all(
    [
      collapse,
      menu,
    ].flatMap((control) => [
      expect(control).toHaveCSS("background-color", expected.fill),
      expect(control).toHaveCSS("border-top-style", "solid"),
      expect(control).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)"),
    ]),
  );

  const viewport = page.viewportSize();
  if (!viewport) {
    throw new Error("The browser viewport must be configured");
  }
  await [
    viewport.height,
    1800,
  ].reduce(async (previous, height) => {
    await previous;
    await page.setViewportSize({
      width: viewport.width,
      height,
    });
    await menu.scrollIntoViewIfNeeded();
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const panelId = await menu.getAttribute("aria-controls");
    const panel = page.locator(`[id="${panelId}"]`);
    await expect(panel).toBeVisible();
    await expect
      .poll(async () => {
        const panelBox = await panel.boundingBox();
        const triggerBox = await menu.boundingBox();
        if (!(panelBox && triggerBox)) {
          return false;
        }
        return (
          Math.abs(
            panelBox.x + panelBox.width - triggerBox.x - triggerBox.width,
          ) < 1 &&
          panelBox.x >= 2 &&
          panelBox.x + panelBox.width <= viewport.width - 2
        );
      })
      .toBe(true);
    await expect
      .poll(async () => {
        const panelBox = await panel.boundingBox();
        const triggerBox = await menu.boundingBox();
        return panelBox && triggerBox
          ? panelBox.y >= triggerBox.y + triggerBox.height
          : false;
      })
      .toBe(true);
    await expect(
      panel.getByRole("button", {
        name: "Edit name",
      }),
    ).toBeVisible();
    if (height === viewport.height) {
      await capture(page, "note-menu.png", {
        fullPage: false,
      });
    }
    if (height === 1800) {
      const panelBox = await panel.boundingBox();
      const triggerBox = await menu.boundingBox();
      if (!(panelBox && triggerBox)) {
        throw new Error("Open menu must be measurable");
      }
      expect(height - triggerBox.y - triggerBox.height).toBeGreaterThan(
        panelBox.height,
      );
    }
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
  }, Promise.resolve());
  await page.setViewportSize(viewport);

  await collapse.click();
  await expect(
    note.getByRole("button", {
      name: "Expand note items",
    }),
  ).toBeVisible();
  await expect(menu).toBeVisible();
  await expect(add).toBeVisible();

  const empty = page
    .getByRole("heading", {
      name: "Empty note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  const emptyMenu = empty.getByRole("button", {
    name: "Note actions",
  });
  await emptyMenu.scrollIntoViewIfNeeded();
  await expect(
    empty.getByRole("button", {
      name: "Collapse note items",
    }),
  ).toBeVisible();
  const emptyBox = await empty.boundingBox();
  const emptyMenuBox = await emptyMenu.boundingBox();
  if (!(emptyBox && emptyMenuBox)) {
    throw new Error("Empty note menu must be visible");
  }
  expect(emptyMenuBox.x + emptyMenuBox.width).toBeCloseTo(
    emptyBox.x + emptyBox.width - 11,
    0,
  );
  const emptyCollapse = empty.getByRole("button", {
    name: "Collapse note items",
  });
  const emptyAdd = empty.getByRole("button", {
    name: "Add note item",
    exact: true,
  });
  await page.mouse.move(0, 0);
  await expect(emptyCollapse.locator("svg")).toHaveCSS(
    "fill",
    await emptyAdd
      .locator("svg")
      .evaluate((element) => getComputedStyle(element).fill),
  );
  await emptyCollapse.click();
  await expect(
    empty.getByRole("button", {
      name: "Expand note items",
    }),
  ).toBeVisible();
});
