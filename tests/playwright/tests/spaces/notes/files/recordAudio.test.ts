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

test("records, pauses and continues audio before publishing one playable WAV", {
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
    name: "Audio capture",
  });
  const readItems = async () => {
    const result = await SpacesHelper.getById(Cookie, space);
    return result.space.type === "notes"
      ? (result.space.values.find((entry) => entry.id === noteId)?.items ?? [])
      : [];
  };
  await page.goto("/en");
  const note = await capture(page, "Audio capture", "Record audio");
  const meter = note.getByRole("meter");
  await expect(meter).toBeAttached();
  const levelTrack = meter.locator("..");
  await expect(levelTrack).toHaveCSS("height", "4px");
  await expect(levelTrack).toHaveCSS("border-top-width", "1px");
  await expect(levelTrack.locator('span[aria-hidden="true"]')).toHaveCSS(
    "height",
    "2px",
  );

  await expect.poll(() => meter.getAttribute("value")).not.toBe("0");
  await expect(
    note.locator('[data-action-log="noteRecording.send"]'),
  ).toBeEnabled();
  const pause = note.locator('[data-action-log="noteRecording.pause"]');
  await expect(pause).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await pause.click();
  await expect(meter).toHaveCount(0);
  const resume = note.locator('[data-action-log="noteRecording.resume"]');
  await page.mouse.move(0, 0);
  await expect(resume).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await resume.click();
  await expect(meter).toBeAttached();
  await note.locator('[data-action-log="noteRecording.send"]').click();
  await expect.poll(async () => (await readItems()).length).toBe(1);
  const item = (await readItems())[0];
  expect(item?.type).toBe("audio");
  const original = await page.request.get(
    FILE_ENDPOINTS.CONTENT(item?.fileId ?? ""),
  );
  expect(original.ok()).toBe(true);
  const bytes = await original.body();
  expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
  expect(bytes.length).toBeGreaterThan(44);
  await note
    .getByRole("button", {
      name: "Play",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      note
        .locator("audio")
        .evaluate(
          (audio: HTMLAudioElement) =>
            Number.isFinite(audio.duration) &&
            audio.duration > 0 &&
            audio.readyState >= 2,
        ),
    )
    .toBe(true);
  await expect(
    note.locator('[data-action-log="noteRecording.send"]'),
  ).toHaveCount(0);
});
