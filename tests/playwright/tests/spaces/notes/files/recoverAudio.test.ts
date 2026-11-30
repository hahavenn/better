import { expect } from "@playwright/test";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/recordings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test.use({
  permissions: [
    "microphone",
  ],
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

test("restores the durable audio prefix after reload and continues it without duplicate publication", {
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
    name: "Recover audio",
  });
  const readItems = async () => {
    const result = await SpacesHelper.getById(Cookie, space);
    return result.space.type === "notes"
      ? (result.space.values.find((note) => note.id === noteId)?.items ?? [])
      : [];
  };
  await page.goto("/en");
  await capture(page, "Recover audio", "Record audio");
  const committed = () =>
    page.evaluate(async (owner) => {
      const root = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle("better-note-recordings");
      const account = await root.getDirectoryHandle(owner);
      const samples: number[] = [];
      for await (const [, handle] of account.entries()) {
        if (handle.kind === "directory") {
          const metadata = JSON.parse(
            await (
              await (await handle.getFileHandle("metadata.json")).getFile()
            ).text(),
          ) as {
            samples: number;
          };
          samples.push(metadata.samples);
        }
      }
      return Math.max(0, ...samples);
    }, user.id);
  await expect.poll(committed).toBeGreaterThanOrEqual(48_000);
  const prefix = await committed();
  await page.reload();
  const resume = page.locator('[data-action-log="noteRecording.resume"]');
  await expect(resume).toHaveCount(1);
  await expect(page.getByRole("meter")).toHaveCount(0);
  await resume.click();
  await expect(page.getByRole("meter")).toBeAttached();
  await expect.poll(committed).toBeGreaterThan(prefix);
  await page.locator('[data-action-log="noteRecording.send"]').click();
  await expect.poll(async () => (await readItems()).length).toBe(1);
  const item = (await readItems())[0];
  const response = await page.request.get(
    FILE_ENDPOINTS.CONTENT(item?.fileId ?? ""),
  );
  const bytes = await response.body();
  expect(bytes.readUInt32LE(40)).toBeGreaterThanOrEqual(prefix * 2);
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
  await page.reload();
  await expect(
    page.locator('[data-action-log="noteRecording.send"]'),
  ).toHaveCount(0);
  expect(await readItems()).toHaveLength(1);
});
