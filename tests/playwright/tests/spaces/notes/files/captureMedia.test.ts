import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/recordings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test.use({
  permissions: [
    "camera",
    "microphone",
    "clipboard-read",
    "clipboard-write",
  ],
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

test("takes and copies a photo, keeps it through close confirmation and records a playable video", {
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
    name: "Camera capture",
  });
  const readItems = async () => {
    const result = await SpacesHelper.getById(Cookie, space);
    return result.space.type === "notes"
      ? (result.space.values.find((note) => note.id === noteId)?.items ?? [])
      : [];
  };
  await page.goto("/en");
  await capture(page, "Camera capture", "Take photo");
  let dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("status")).not.toContainText("0:00");
  await expect
    .poll(() =>
      dialog
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.videoWidth),
    )
    .toBeGreaterThan(0);
  await dialog
    .getByRole("button", {
      name: "Take photo",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-busy", "false");
  await page
    .getByRole("button", {
      name: "Copy",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Image copied", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      async () => (await navigator.clipboard.read())[0]?.types,
    ),
  ).toContain("image/png");
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Close preview",
      exact: true,
    })
    .and(page.locator('button:not([tabindex="-1"])'))
    .click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page
    .getByRole("button", {
      name: "Keep",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAttribute("aria-busy", "false");
  await dialog
    .getByRole("button", {
      name: "Retake",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      page
        .getByRole("dialog")
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.videoWidth),
    )
    .toBeGreaterThan(0);
  await page
    .getByRole("button", {
      name: "Take photo",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toHaveAttribute("aria-busy", "false");
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Add",
      exact: true,
    })
    .click();
  await expect.poll(async () => (await readItems()).length).toBe(1);
  await capture(page, "Camera capture", "Record video");
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Record",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("button", {
      name: "Pause",
      exact: true,
    }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.getByRole("dialog").getByRole("status").first().textContent(),
    )
    .not.toContain("0:00");
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Pause",
      exact: true,
    })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Continue",
      exact: true,
    })
    .click();
  await page
    .getByRole("dialog")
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
    .poll(async () => (await readItems()).map((item) => item.type))
    .toEqual([
      "image",
      "video",
    ]);
});
