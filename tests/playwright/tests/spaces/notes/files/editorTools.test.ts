import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import mediaAction from "~~/tests/playwright/helpers/mediaAction.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;
const FORMAT_LABEL = /^Color format:/;

test.use({
  permissions: [
    "clipboard-read",
    "clipboard-write",
  ],
});
test("edits color on both square axes, wheels native sliders, erases only ink and keeps dialogs inside the viewport", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    themePalette: "blue",
  });
  const space = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Editor tools",
    description: null,
  });
  await NotesHelper.createOne(space, Cookie, {
    name: "Tools",
  });
  await page.goto("/en");
  const note = page
    .getByRole("heading", {
      name: "Tools",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Add note item",
      exact: true,
    })
    .click();
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 300;
    const c = canvas.getContext("2d");
    if (!c) {
      throw new Error("No canvas");
    }
    c.fillStyle = "#224466";
    c.fillRect(0, 0, 400, 300);
    return canvas.toDataURL().split(",")[1];
  });
  if (!png) {
    throw new Error("No PNG");
  }
  await note.locator('input[type="file"]').setInputFiles({
    name: "tools.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await mediaAction(page, "Edit");
  const editor = page.getByRole("dialog", {
    name: EDITOR_TITLE,
  });
  await editor
    .getByRole("button", {
      name: "Brush",
      exact: true,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "Color",
      exact: true,
    })
    .click();
  const square = editor.getByRole("group", {
    name: "Saturation and brightness",
    exact: true,
  });
  const box = await square.boundingBox();
  if (!box) {
    throw new Error("Missing color square");
  }
  const hex = editor.getByRole("textbox", {
    name: "HEX",
    exact: true,
  });
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.1);
  await page.mouse.down();
  await expect(hex).not.toHaveValue("#ef4444");
  const upperColor = await hex.inputValue();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.8);
  await page.mouse.up();
  await expect(hex).not.toHaveValue(upperColor);
  await hex.fill("#ff0000");
  await hex.fill("#xyz000");
  await expect(hex).toHaveValue("#ff0000");
  const opacity = editor.getByRole("slider", {
    name: "Opacity",
    exact: true,
  });
  await opacity.focus();
  await opacity.press("End");
  await opacity.press("ArrowLeft");
  await expect(opacity).toHaveValue("99");
  await opacity.hover();
  await page.mouse.wheel(0, 40);
  await expect(opacity).toHaveValue("98");
  await page.mouse.wheel(40, 0);
  await expect(opacity).toHaveValue("99");
  await capture(page, "editor-color-picker.png", {
    fullPage: false,
  });
  await editor
    .getByRole("button", {
      name: "Copy color",
      exact: true,
    })
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("#ff0000fc");
  await editor
    .getByRole("button", {
      name: FORMAT_LABEL,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "Copy color",
      exact: true,
    })
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("rgba(255, 0, 0, 0.99)");
  await opacity.focus();
  await opacity.press("End");
  await editor
    .getByRole("button", {
      name: "Confirm color",
      exact: true,
    })
    .click();
  const canvas = editor.locator('canvas[tabindex="0"]');
  const image = await canvas.boundingBox();
  if (!image) {
    throw new Error("Missing image");
  }
  const draw = async () => {
    await page.mouse.move(
      image.x + image.width * 0.25,
      image.y + image.height * 0.5,
    );
    await page.mouse.down();
    await page.mouse.move(
      image.x + image.width * 0.75,
      image.y + image.height * 0.5,
      {
        steps: 5,
      },
    );
    await page.mouse.up();
  };
  await draw();
  await editor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  const pixel = () =>
    canvas.evaluate((c: HTMLCanvasElement) =>
      Array.from(
        c.getContext("2d")?.getImageData(c.width / 2, c.height / 2, 1, 1)
          .data ?? [],
      ),
    );
  await expect.poll(pixel).toEqual([
    255,
    0,
    0,
    255,
  ]);
  await editor
    .getByRole("button", {
      name: "Eraser",
      exact: true,
    })
    .click();
  await draw();
  await editor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  await expect.poll(pixel).toEqual([
    34,
    68,
    102,
    255,
  ]);
  await editor
    .getByRole("button", {
      name: "Text",
      exact: true,
    })
    .click();
  await editor
    .getByRole("checkbox", {
      name: "Background",
      exact: true,
    })
    .check();
  await page.mouse.click(
    image.x + image.width * 0.25,
    image.y + image.height * 0.3,
  );
  await editor
    .getByRole("textbox", {
      name: "Photo text",
      exact: true,
    })
    .fill("X");
  await editor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  const textPixel = () =>
    canvas.evaluate((c: HTMLCanvasElement) =>
      Array.from(
        c.getContext("2d")?.getImageData(c.width * 0.5, c.height * 0.35, 1, 1)
          .data ?? [],
      ),
    );
  await expect.poll(textPixel).toEqual([
    255,
    255,
    255,
    255,
  ]);
  await editor
    .getByRole("button", {
      name: "Eraser",
      exact: true,
    })
    .click();
  await page.mouse.move(
    image.x + image.width * 0.25,
    image.y + image.height * 0.35,
  );
  await page.mouse.down();
  await page.mouse.move(
    image.x + image.width * 0.75,
    image.y + image.height * 0.35,
    {
      steps: 5,
    },
  );
  await page.mouse.up();
  await editor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  await expect.poll(textPixel).toEqual([
    255,
    255,
    255,
    255,
  ]);
  const viewport = page.viewportSize();
  const surface = await editor.boundingBox();
  if (!(viewport && surface)) {
    throw new Error("No viewport");
  }
  expect(surface.x).toBeGreaterThanOrEqual(0);
  expect(surface.y).toBeGreaterThanOrEqual(0);
  expect(surface.x + surface.width).toBeLessThanOrEqual(viewport.width);
  expect(surface.y + surface.height).toBeLessThanOrEqual(viewport.height);
  await editor
    .getByRole("button", {
      name: "Close dialog",
      exact: true,
    })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", {
      name: "Discard changes",
      exact: true,
    })
    .click();
  await expect(editor).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Close dialog",
      exact: true,
    })
    .click();
});
