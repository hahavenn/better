import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/recordings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const DURATION = /\d+:\d{2}/;

test.use({
  launchOptions: {
    args: [
      "--enable-usermedia-screen-capturing",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--auto-select-tab-capture-source-by-title=Better screen capture",
      "--allow-http-screen-capture",
    ],
  },
});

test("records a browser-selected tab, pauses, continues and publishes a playable screen recording", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const space = await SpacesHelper.notes.createOne(Cookie, user.id);
  const noteId = await NotesHelper.createOne(space, Cookie, {
    name: "Screen capture",
  });
  await page.goto("/en");
  await page.evaluate(() => {
    document.title = "Better screen capture";
  });
  await capture(page, "Screen capture", "Record screen");
  await page
    .getByRole("button", {
      name: "Choose screen and start",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("button", {
      name: "Pause",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Microphone off", {
      exact: false,
    }),
  ).toBeVisible();
  await expect
    .poll(() =>
      dialog
        .getByRole("status")
        .filter({
          hasText: DURATION,
        })
        .textContent(),
    )
    .not.toContain("0:00");
  await dialog
    .getByRole("button", {
      name: "Pause",
      exact: true,
    })
    .click();
  await page.mouse.move(0, 0);
  await expect(
    dialog.getByRole("button", {
      name: "Continue",
      exact: true,
    }),
  ).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.evaluate(() => {
    document.title = "Better screen capture";
  });
  await dialog
    .getByRole("button", {
      name: "Continue",
      exact: true,
    })
    .click();
  await dialog
    .getByRole("button", {
      name: "Finish",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-busy", "false");
  await expect
    .poll(() =>
      page
        .getByRole("dialog")
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.readyState >= 2),
    )
    .toBe(true);
  const preview = page.getByRole("dialog").locator("video");
  await preview.evaluate(async (video: HTMLVideoElement) => {
    video.muted = true;
    await video.play();
  });
  await expect
    .poll(() =>
      preview.evaluate((video: HTMLVideoElement) => video.currentTime),
    )
    .toBeGreaterThan(0.15);
  await preview.evaluate((video: HTMLVideoElement) => video.pause());
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Add",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => {
      const result = await SpacesHelper.getById(Cookie, space);
      return result.space.type === "notes"
        ? result.space.values
            .find((note) => note.id === noteId)
            ?.items.map((item) => item.type)
        : [];
    })
    .toEqual([
      "video",
    ]);
});
