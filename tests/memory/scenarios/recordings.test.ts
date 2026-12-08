import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/recordings.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import objectUrlCount from "../helpers/objectUrlCount.js";

import { test } from "../fixtures.js";

const DURATION = /\d+:\d{2}/;

test.use({
  permissions: [
    "microphone",
    "camera",
  ],
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

test("bounds microphone, camera and preview resources after repeated recording disposal", {
  tag: [
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    successToastsEnabled: false,
    infoToastsEnabled: false,
  });
  const space = await SpacesHelper.notes.createOne(Cookie, user.id);
  await NotesHelper.createOne(space, Cookie, {
    name: "Memory recording",
  });
  await page.addInitScript(() => {
    const active = new Set<MediaStreamTrack>();
    const acquire = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await acquire(constraints);
      for (const track of stream.getTracks()) {
        active.add(track);
        const stop = track.stop.bind(track);
        track.stop = () => {
          active.delete(track);
          stop();
        };
      }
      return stream;
    };
    Object.defineProperty(globalThis, "__betterRecordingTracks", {
      value: () => active.size,
    });
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await checkMemory(async () => {
    const note = await capture(page, "Memory recording", "Record audio");
    await expect(
      note.locator('[data-action-log="noteRecording.send"]'),
    ).toBeEnabled();
    await note.locator('[data-action-log="noteRecording.pause"]').click();
    await note
      .locator('[data-action-log="noteRecording.delete.request"]')
      .click();
    const confirm = page.getByRole("alertdialog");
    await confirm
      .getByRole("button", {
        name: "Delete",
        exact: true,
      })
      .click();
    await expect(confirm).toHaveCount(0);
    await capture(page, "Memory recording", "Take photo");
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
    await expect(page.getByRole("dialog")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: "Close dialog",
        exact: true,
      })
      .and(page.locator('button:not([tabindex="-1"])'))
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", {
        name: "Delete",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        (
          globalThis as unknown as {
            __betterRecordingTracks: () => number;
          }
        ).__betterRecordingTracks(),
      ),
    ).toBe(0);
    expect(await objectUrlCount(page)).toBe(0);
    await capture(page, "Memory recording", "Record video");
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
    await expect(
      page.getByRole("dialog").getByRole("status").filter({
        hasText: DURATION,
      }),
    ).not.toContainText("0:00");
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: "Finish",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toHaveAttribute(
      "aria-busy",
      "false",
    );
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: "Close dialog",
        exact: true,
      })
      .and(page.locator('button:not([tabindex="-1"])'))
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", {
        name: "Delete",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        (
          globalThis as unknown as {
            __betterRecordingTracks: () => number;
          }
        ).__betterRecordingTracks(),
      ),
    ).toBe(0);
    expect(await objectUrlCount(page)).toBe(0);

    await expect(
      note.locator('[data-action-log="noteRecording.delete.request"]'),
    ).toHaveCount(0);
  });
});
