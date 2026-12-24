import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("completes the interactive Notes tutorial through real controls", {
  tag: [
    "@space/notes",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await page.addInitScript(() => {
    Math.random = () => 0.25;
  });
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        description: "Tutorial steps description",
        name: "Tutorial steps space",
      }),
    ],
    Cookie,
  );
  await page.goto("/en");

  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Start tutorial",
    })
    .click();

  let tutorial = page.getByRole("dialog", {
    name: "Add a note",
  });
  await expect(tutorial).toBeVisible();
  await expect(tutorial).toContainText("Step 1 of 10");
  await expect(page.locator('[data-tutorial-active="true"]')).toHaveCount(1);
  const geometry = await page.evaluate(() => {
    const target = document.querySelector<HTMLElement>(
      '[data-tutorial-active="true"]',
    );
    const outline = document.querySelector<HTMLElement>(".target_outline");
    const tooltip = document.querySelector<HTMLElement>(".tooltip");
    if (!(target && outline && tooltip)) {
      return null;
    }

    const targetRect = target.getBoundingClientRect();
    const outlineRect = outline.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    return {
      outline: {
        bottom: outlineRect.bottom,
        left: outlineRect.left,
        right: outlineRect.right,
        top: outlineRect.top,
      },
      target: {
        bottom: targetRect.bottom,
        left: targetRect.left,
        right: targetRect.right,
        top: targetRect.top,
      },
      tooltip: {
        bottom: tooltipRect.bottom,
        left: tooltipRect.left,
        right: tooltipRect.right,
        top: tooltipRect.top,
      },
      viewport: {
        height: innerHeight,
        width: document.documentElement.clientWidth,
      },
    };
  });
  expect(geometry).not.toBeNull();
  expect(geometry?.outline.left).toBeLessThan(geometry?.target.left ?? 0);
  expect(geometry?.outline.top).toBeLessThan(geometry?.target.top ?? 0);
  expect(geometry?.outline.right).toBeGreaterThan(geometry?.target.right ?? 0);
  expect(geometry?.outline.bottom).toBeGreaterThan(
    geometry?.target.bottom ?? 0,
  );
  expect(geometry?.tooltip.left).toBeGreaterThanOrEqual(0);
  expect(geometry?.tooltip.top).toBeGreaterThanOrEqual(0);
  expect(geometry?.tooltip.right).toBeLessThanOrEqual(
    geometry?.viewport.width ?? 0,
  );
  expect(geometry?.tooltip.bottom).toBeLessThanOrEqual(
    geometry?.viewport.height ?? 0,
  );
  const expected = await colors(page, {
    border: "--plt-neutral-border-focus",
  });
  await expect(tutorial).toHaveCSS("border-top-color", expected.border);
  await expect(tutorial).toHaveCSS("border-top-width", "2px");
  await capture(page, "notes-tutorial-first-step.png");

  await page
    .getByRole("button", {
      name: "Add note",
    })
    .click();
  tutorial = page.getByRole("dialog", {
    name: "New note form",
  });
  await expect(tutorial).toBeVisible();
  const noteName = page.getByLabel("New note name");
  await expect(noteName).toBeFocused();
  await expect(tutorial).toBeInViewport({
    ratio: 1,
  });
  await noteName.fill("Tutorial note");
  await noteName.press("Enter");

  tutorial = page.getByRole("dialog", {
    name: "Note menu",
  });
  await expect(tutorial).toBeVisible();
  const note = page
    .getByRole("heading", {
      name: "Tutorial note",
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Note actions",
    })
    .click();

  tutorial = page.getByRole("dialog", {
    name: "Add an item",
  });
  await expect(tutorial).toBeVisible();
  await page
    .getByRole("button", {
      exact: true,
      name: "Add item",
    })
    .click();

  tutorial = page.getByRole("dialog", {
    name: "New item form",
  });
  await expect(tutorial).toBeVisible();
  const itemInput = note.getByLabel("Enter new note item");
  await expect(itemInput).toBeFocused();
  await expect(tutorial).toBeInViewport({
    ratio: 1,
  });
  await itemInput.fill("Tutorial item");
  await itemInput.press("Enter");
  await expect(
    note.getByText("Tutorial item", {
      exact: true,
    }),
  ).toBeVisible();
  await tutorial
    .getByRole("button", {
      name: "Next",
    })
    .click();

  tutorial = page.getByRole("dialog", {
    name: "Files in a note",
  });
  await expect(tutorial).toBeVisible();
  await expect(tutorial).toContainText("Uploading starts automatically");
  let openedPicker = false;
  page.once("filechooser", () => {
    openedPicker = true;
  });
  await tutorial
    .getByRole("button", {
      name: "Next",
    })
    .click();
  expect(openedPicker).toBe(false);

  tutorial = page.getByRole("dialog", {
    name: "Item actions",
  });
  await expect(tutorial).toBeVisible();
  const item = note
    .getByText("Tutorial item", {
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await item.hover();
  await tutorial
    .getByRole("button", {
      name: "Next",
    })
    .click();

  tutorial = page.getByRole("dialog", {
    name: "Item menu",
  });
  await expect(tutorial).toBeVisible();
  await item
    .getByRole("button", {
      name: "Note item actions",
    })
    .click();

  tutorial = page.getByRole("dialog", {
    name: "Space menu",
  });
  await expect(tutorial).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Edit",
    }),
  ).toBeVisible();
  await tutorial
    .getByRole("button", {
      name: "Next",
    })
    .click();
  tutorial = page.getByRole("dialog", {
    name: "Create workspaces",
  });
  await expect(tutorial).toBeVisible();
  await expect(tutorial).toContainText("Step 10 of 10");
  await expect(tutorial).toContainText("+ Create");
  await expect(
    page.getByRole("button", {
      name: "Create space",
      exact: true,
    }),
  ).toHaveAttribute("data-tutorial-active", "true");
  const currentUrl = page.url();
  await tutorial
    .getByRole("button", {
      name: "Finish",
    })
    .click();
  await expect(page).toHaveURL(currentUrl);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
