import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import mediaAction from "~~/tests/playwright/helpers/mediaAction.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import objectUrlCount from "../helpers/objectUrlCount.js";

import { test } from "../fixtures.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;

test("bounds retained media resources across image and video previews", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { page, Cookie, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Memory media",
  });
  await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    await readFile("tests/fixtures/files/sampleImage.png"),
    {
      name: "memoryImage.png",
      mime: "image/png",
    },
  );
  await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    await readFile("tests/fixtures/files/sampleVideo.mp4"),
    {
      name: "memoryVideo.mp4",
      mime: "video/mp4",
    },
  );
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const image = page.getByRole("button", {
    name: "Open memoryImage.png",
    exact: true,
  });
  const video = page.getByRole("button", {
    name: "Open memoryVideo.mp4",
    exact: true,
  });
  await expect(image.locator("img")).toBeVisible();
  await expect(video.locator("img")).toBeVisible();
  await expect.poll(() => objectUrlCount(page)).toBe(2);
  await checkMemory(async () => {
    await image.click();
    const imageDialog = page.getByRole("dialog", {
      name: "memoryImage.png",
      exact: true,
    });
    await expect(imageDialog).toHaveAttribute("aria-busy", "false");
    await mediaAction(page, "Edit");
    const editor = page.getByRole("dialog", {
      name: EDITOR_TITLE,
    });
    await expect(
      editor.getByRole("button", {
        name: "Pan",
        exact: true,
      }),
    ).toBeEnabled();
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
    await editor
      .getByRole("textbox", {
        name: "HEX",
        exact: true,
      })
      .fill("#ff0000");
    await editor
      .getByRole("button", {
        name: "Confirm color",
        exact: true,
      })
      .click();
    await editor
      .getByRole("button", {
        name: "Close dialog",
        exact: true,
      })
      .click();
    await expect(editor).toHaveCount(0);
    await expect(imageDialog).toHaveAttribute("aria-busy", "false");
    await page.keyboard.press("Escape");
    await expect(imageDialog).toHaveCount(0);
    await video.click();
    const videoDialog = page.getByRole("dialog", {
      name: "memoryVideo.mp4",
      exact: true,
    });
    await expect(videoDialog).toHaveAttribute("aria-busy", "false");
    await expect
      .poll(() =>
        videoDialog
          .locator("video")
          .evaluate((element: HTMLVideoElement) => element.readyState >= 2),
      )
      .toBe(true);
    await page.keyboard.press("Escape");
    await expect(videoDialog).toHaveCount(0);
    expect(await objectUrlCount(page)).toBe(2);
  });
});
