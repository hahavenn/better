import { chromium, expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/recordings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "reopens the same browser profile and sends its recovered audio without requesting a microphone",
  {
    tag: [
      "@files",
      "@space/notes",
    ],
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page: fixturePage, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceTutorials: [
        "notes",
      ],
    });
    const space = await SpacesHelper.notes.createOne(Cookie, user.id);
    const noteId = await NotesHelper.createOne(space, Cookie, {
      name: "Reopened audio",
    });
    const profile = testInfo.outputPath("recording-profile");
    const baseURL = testInfo.project.use.baseURL;
    if (typeof baseURL !== "string") {
      throw new Error("Missing app URL");
    }
    const options = {
      headless: true,
      baseURL,
      permissions: [
        "microphone",
      ],
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
      viewport: testInfo.project.use.viewport ?? {
        width: 1440,
        height: 900,
      },
    };
    let context = await chromium.launchPersistentContext(profile, options);
    try {
      await context.addCookies(await fixturePage.context().cookies());
      let page = context.pages()[0] ?? (await context.newPage());
      await page.goto("/en");
      await capture(page, "Reopened audio", "Record audio");
      await expect
        .poll(() =>
          page.evaluate(async (owner) => {
            const root = await (
              await (
                await navigator.storage.getDirectory()
              ).getDirectoryHandle("better-note-recordings")
            ).getDirectoryHandle(owner);
            for await (const [, handle] of root.entries()) {
              if (handle.kind === "directory") {
                const file = await (
                  await handle.getFileHandle("metadata.json")
                ).getFile();
                const data = JSON.parse(await file.text()) as {
                  samples: number;
                };
                if (data.samples >= 48_000) {
                  return true;
                }
              }
            }
            return false;
          }, user.id),
        )
        .toBe(true);
      await context.close();
      context = await chromium.launchPersistentContext(profile, options);
      // Session cookies expire on browser shutdown; sign into the same owner.
      await context.addCookies(await fixturePage.context().cookies());
      let grants = 0;
      await context.exposeBinding("recordingMicrophoneGranted", () => {
        grants++;
      });
      await context.addInitScript(() => {
        const acquire = navigator.mediaDevices.getUserMedia.bind(
          navigator.mediaDevices,
        );
        navigator.mediaDevices.getUserMedia = (...args) => {
          (
            globalThis as unknown as {
              recordingMicrophoneGranted: () => Promise<void>;
            }
          ).recordingMicrophoneGranted();
          return acquire(...args);
        };
      });
      page = context.pages()[0] ?? (await context.newPage());
      await page.goto("/en");
      await expect(
        page.locator('[data-action-log="noteRecording.resume"]'),
      ).toHaveCount(1);
      expect(grants).toBe(0);
      await page.locator('[data-action-log="noteRecording.send"]').click();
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
          "audio",
        ]);
      expect(grants).toBe(0);
      await page
        .getByRole("button", {
          name: "Play",
          exact: true,
        })
        .click();
      await expect
        .poll(() =>
          page
            .locator("audio")
            .evaluate(
              (audio: HTMLAudioElement) =>
                audio.readyState >= 2 &&
                Number.isFinite(audio.duration) &&
                audio.duration >= 1,
            ),
        )
        .toBe(true);
    } finally {
      await context.close();
    }
  },
);
