import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import mediaAction from "~~/tests/playwright/helpers/mediaAction.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;
const PIXEL_COUNT = /\d+/;

test("reviews mixed media, edits text and crop at native size, confirms before upload and releases the editor", {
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
  });
  const space = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Image editor",
    description: null,
  });
  const noteId = await NotesHelper.createOne(space, Cookie, {
    name: "Image editing",
  });
  await page.goto("/en");
  const note = page
    .getByRole("heading", {
      name: "Image editing",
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
    throw new Error("Missing image bytes");
  }
  await note.locator('input[type="file"]').setInputFiles([
    {
      name: "photo.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    },
    {
      name: "clip.mp4",
      mimeType: "video/mp4",
      buffer: await readFile("tests/fixtures/files/sampleVideo.mp4"),
    },
  ]);
  const preview = page.getByRole("dialog");
  await expect(preview).toHaveAttribute("aria-busy", "false");
  await expect(
    preview.getByRole("button", {
      name: "Next media",
      exact: true,
    }),
  ).toBeEnabled();
  await mediaAction(page, "Edit");
  const editor = page.getByRole("dialog", {
    name: EDITOR_TITLE,
  });
  await expect(
    editor.getByRole("button", {
      name: "Pan",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  const canvas = editor.locator('canvas[tabindex="0"]');
  await expect(canvas).toHaveAttribute("width", PIXEL_COUNT);
  const initial = await canvas.boundingBox();
  if (!initial) {
    throw new Error("Missing canvas geometry");
  }
  expect(initial.width).toBeLessThanOrEqual(400);
  expect(initial.height).toBeLessThanOrEqual(300);
  await canvas.hover({
    position: {
      x: initial.width * 0.75,
      y: initial.height * 0.5,
    },
  });
  await page.mouse.wheel(0, -240);
  await expect
    .poll(async () => (await canvas.boundingBox())?.width ?? 0)
    .toBeGreaterThan(initial.width);
  await page.mouse.wheel(0, 300);
  await expect
    .poll(async () => (await canvas.boundingBox())?.width ?? 0)
    .toBeCloseTo(initial.width, 0);
  const afterWheel = await canvas.boundingBox();
  expect(afterWheel?.x).toBeCloseTo(initial.x, 0);
  expect(afterWheel?.y).toBeCloseTo(initial.y, 0);
  const touch = await page.context().newCDPSession(page);
  await touch.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 2,
  });
  const center = {
    x: initial.x + initial.width / 2,
    y: initial.y + initial.height / 2,
  };
  const contacts = (distance: number) => [
    {
      id: 1,
      x: center.x - distance / 2,
      y: center.y,
    },
    {
      id: 2,
      x: center.x + distance / 2,
      y: center.y,
    },
  ];
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: contacts(60),
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: contacts(90),
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(async () => (await canvas.boundingBox())?.width ?? 0)
    .toBeGreaterThan(initial.width);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: contacts(90),
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: contacts(60),
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(async () => (await canvas.boundingBox())?.width ?? 0)
    .toBeCloseTo(initial.width, 0);
  const afterPinch = await canvas.boundingBox();
  expect(afterPinch?.x).toBeCloseTo(initial.x, 0);
  expect(afterPinch?.y).toBeCloseTo(initial.y, 0);
  await touch.detach();
  await expect(
    editor.getByRole("button", {
      name: "Undo",
      exact: true,
    }),
  ).toBeDisabled();
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await canvas.focus();
    await page.keyboard.press("f");
    await expect(
      editor.getByRole("button", {
        name: "Exit fullscreen",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("f");
    await editor
      .getByRole("button", {
        name: "Pan",
        exact: true,
      })
      .click();
    await page.keyboard.press("f");
    await expect(
      editor.getByRole("button", {
        name: "Exit fullscreen",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("f");
  }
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
  const rect = await canvas.boundingBox();
  if (!rect) {
    throw new Error("Missing canvas");
  }
  await page.mouse.click(
    rect.x + rect.width * 0.25,
    rect.y + rect.height * 0.3,
  );
  const input = editor.getByRole("textbox", {
    name: "Photo text",
    exact: true,
  });
  await input.fill("Alpha beta gamma delta\nSecond line");
  const height = (await input.boundingBox())?.height ?? 0;
  await input.fill("Short");
  expect((await input.boundingBox())?.height ?? 0).toBeLessThan(height);
  await input.fill("Alpha beta gamma delta\nSecond line");
  await input.press("Escape");
  const widthHandle = editor.getByRole("button", {
    name: "Change text width from the right edge with the arrow keys or drag",
    exact: true,
  });
  const textPreview = editor.getByRole("button", {
    name: "Edit this text",
    exact: true,
  });
  const fontBefore = await textPreview.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize),
  );
  await widthHandle.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(
    await textPreview.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    ),
  ).toBe(fontBefore);
  const linesBefore = await textPreview.locator("span").count();
  await editor
    .getByRole("button", {
      name: "Scale the text frame proportionally with the arrow keys or drag the corner",
      exact: true,
    })
    .focus();
  await page.keyboard.press("ArrowRight");
  expect(
    await textPreview.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    ),
  ).toBeGreaterThan(fontBefore);
  expect(await textPreview.locator("span").count()).toBe(linesBefore);
  await capture(page, "editor-text-frame.png", {
    fullPage: false,
  });
  await editor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  await expect(input).toHaveCount(0);
  await expect(
    editor.getByRole("button", {
      name: "Undo",
      exact: true,
    }),
  ).toBeEnabled();
  await editor
    .getByRole("button", {
      name: "Crop",
      exact: true,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "1:1",
      exact: true,
    })
    .click();
  await expect(
    editor.getByRole("button", {
      name: "1:1",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await editor
    .getByRole("button", {
      name: "Pan",
      exact: true,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "Crop",
      exact: true,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "1:1",
      exact: true,
    })
    .click();
  await editor
    .getByRole("button", {
      name: "Crop",
      exact: true,
    })
    .last()
    .click();
  await editor
    .getByRole("button", {
      name: "Apply",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("dialog", {
      name: EDITOR_TITLE,
    }),
  ).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-busy", "false");
  const resultImage = page.getByRole("dialog").getByRole("img", {
    name: "photo.png",
    exact: true,
  });
  await expect(resultImage).toBeVisible();
  expect(
    await resultImage.evaluate((img: HTMLImageElement) => [
      img.naturalWidth,
      img.naturalHeight,
    ]),
  ).toEqual([
    300,
    300,
  ]);
  const before = await SpacesHelper.getById(Cookie, space);
  expect(
    before.space.type === "notes"
      ? before.space.values.find((n) => n.id === noteId)?.items
      : undefined,
  ).toHaveLength(0);
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Add files",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => {
      const data = await SpacesHelper.getById(Cookie, space);
      return data.space.type === "notes"
        ? data.space.values.find((n) => n.id === noteId)?.items.length
        : 0;
    })
    .toBe(2);
  await expect(
    note.getByRole("button", {
      name: "Open photo.png",
      exact: true,
    }),
  ).toBeVisible();
  const readPhoto = async () => {
    const result = await SpacesHelper.getById(Cookie, space);
    if (result.space.type !== "notes") {
      throw new Error("Wrong space type");
    }
    const item = result.space.values
      .find((value) => value.id === noteId)
      ?.items.find((value) => value.type === "image");
    if (!item?.file) {
      throw new Error("Missing published photo");
    }
    return item;
  };
  const published = await readPhoto();
  const openPhoto = note.getByRole("button", {
    name: "Open photo.png",
    exact: true,
  });
  const firstThumbnail = await openPhoto.locator("img").getAttribute("src");
  await openPhoto.click();
  await mediaAction(page, "Edit");
  const remoteEditor = page.getByRole("dialog", {
    name: EDITOR_TITLE,
  });
  await expect(
    remoteEditor.getByRole("button", {
      name: "Pan",
      exact: true,
    }),
  ).toBeEnabled();
  const flip = remoteEditor.getByRole("button", {
    name: "Flip horizontally",
    exact: true,
  });
  if (!(await flip.isVisible())) {
    await remoteEditor
      .getByRole("button", {
        name: "Rotate and flip",
        exact: true,
      })
      .click();
  }
  await flip.click();
  await remoteEditor
    .getByRole("button", {
      name: "Confirm tool changes",
      exact: true,
    })
    .click();
  await remoteEditor
    .getByRole("button", {
      name: "Apply",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-busy", "false");
  expect((await readPhoto()).fileId).toBe(published.fileId);
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Save changes",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => (await readPhoto()).fileId)
    .not.toBe(published.fileId);
  expect(await readPhoto()).toMatchObject({
    id: published.id,
    noteId: published.noteId,
    value: published.value,
    complete: published.complete,
    createdAt: published.createdAt,
  });
  await expect
    .poll(() => openPhoto.locator("img").getAttribute("src"))
    .not.toBe(firstThumbnail);
  const edited = await readPhoto();
  await openPhoto.click();
  const chooser = page.waitForEvent("filechooser");
  await mediaAction(page, "Replace");
  await (await chooser).setFiles({
    name: "replacement.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(
    page.getByRole("dialog").getByRole("button", {
      name: "Save changes",
      exact: true,
    }),
  ).toBeEnabled();
  expect((await readPhoto()).fileId).toBe(edited.fileId);
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Save changes",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => (await readPhoto()).file?.name)
    .toBe("replacement.png");
  expect(await readPhoto()).toMatchObject({
    id: published.id,
    noteId: published.noteId,
    value: published.value,
    complete: published.complete,
  });
});
