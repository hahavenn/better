import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const SPEED_LABEL = /^Playback speed:/;
const RUSSIAN_SPEED_LABEL = /^Скорость воспроизведения:/;

/**
 * Build an eight-second PCM recording for real browser playback and seeking.
 *
 * @return Mono WAV bytes at 8 kHz, without external encoders.
 */
function __recording() {
  const bytes = Buffer.alloc(44 + 8 * 8000 * 2);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24);
  bytes.writeUInt32LE(16_000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  return bytes;
}

test("plays and seeks audio, cycles speed, retries failures and releases removed players", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Audio player",
    description: null,
  });
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Recordings",
  });
  await NoteFilesHelper.publish(Cookie, spaceId, noteId, __recording(), {
    name: "meeting.wav",
    mime: "audio/wav",
  });
  const retry = await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    __recording(),
    {
      name: "retry.wav",
      mime: "audio/wav",
    },
  );
  let mediaRequests = 0;
  const warnings: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  page.on("console", (message) => {
    if (message.text().includes("[intlify]")) {
      warnings.push(message.text());
    }
  });
  page.on("request", (request) => {
    if (request.url().includes("/api/files/")) {
      mediaRequests += 1;
    }
  });
  await page.route(
    `**/api/files/${retry.file.id}`,
    (route) =>
      route.fulfill({
        status: 500,
        body: "Unavailable",
      }),
    {
      times: 1,
    },
  );
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const player = page.getByRole("group", {
    name: "Play audio meeting.wav",
    exact: true,
  });
  const other = page.getByRole("group", {
    name: "Play audio retry.wav",
    exact: true,
  });
  await expect(player).toBeVisible();
  const audio = player.locator("audio");
  const speed = player.getByRole("button", {
    name: SPEED_LABEL,
  });
  await speed.focus();
  await speed.press("Enter");
  await expect(speed).toHaveText("1.25×");
  await expect(speed).toBeFocused();
  await speed.press("Space");
  await expect(speed).toHaveText("1.5×");
  await expect(speed).toBeFocused();
  await speed.click();
  await expect(speed).toHaveText("2×");
  await speed.click();
  await expect(speed).toHaveText("1×");
  await expect(
    other.getByRole("button", {
      name: SPEED_LABEL,
    }),
  ).toHaveText("1×");
  expect(mediaRequests).toBe(0);
  await player
    .getByRole("button", {
      name: "Play",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      audio.evaluate((element: HTMLAudioElement) => element.currentTime),
    )
    .toBeGreaterThan(0);
  await speed.click();
  expect(
    await audio.evaluate((element: HTMLAudioElement) => element.playbackRate),
  ).toBe(1.25);
  await player
    .getByRole("button", {
      name: "Pause",
      exact: true,
    })
    .click();
  expect(
    await audio.evaluate((element: HTMLAudioElement) => element.paused),
  ).toBe(true);
  const seek = player.getByRole("slider", {
    name: "Playback position",
  });
  await seek.focus();
  await seek.press("End");
  await expect
    .poll(() =>
      audio.evaluate((element: HTMLAudioElement) => element.currentTime),
    )
    .toBe(8);
  await seek.press("Home");
  await expect
    .poll(() =>
      audio.evaluate((element: HTMLAudioElement) => element.currentTime),
    )
    .toBe(0);
  await expect(
    player.getByText("0:00 / 0:08", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    player.getByText("0:00 / 0:08", {
      exact: true,
    }),
  ).toHaveCSS("font-size", "14px");
  await expect(
    speed.getByText("1.25×", {
      exact: true,
    }),
  ).toHaveCSS("font-size", "14px");
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: test.info().outputPath("audio-player.png"),
    fullPage: true,
    animations: "disabled",
  });
  await other
    .getByRole("button", {
      name: "Play",
      exact: true,
    })
    .click();
  await expect(other.getByRole("alert")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("audio-error.png"),
    fullPage: true,
    animations: "disabled",
  });
  await other
    .getByRole("button", {
      name: "Try playing again",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      other
        .locator("audio")
        .evaluate((element: HTMLAudioElement) => element.currentTime),
    )
    .toBeGreaterThan(0);
  await other
    .getByRole("button", {
      name: "Pause",
      exact: true,
    })
    .click();
  await expect(other.getByRole("alert")).toHaveCount(0);
  await page.goto("/ru");
  await waitForNuxtHydration(page);
  const russianSpeed = page
    .getByRole("group", {
      name: "Воспроизвести аудио meeting.wav",
      exact: true,
    })
    .getByRole("button", {
      name: RUSSIAN_SPEED_LABEL,
    });
  await expect(russianSpeed).toHaveAttribute("title", "Переключить на 1,25×");
  await russianSpeed.click();
  await expect(russianSpeed).toHaveText("1,25×");
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await player
    .getByRole("button", {
      name: "Play",
      exact: true,
    })
    .click();
  const oldAudio = await audio.elementHandle();
  if (!oldAudio) {
    throw new Error("Missing audio before removing note");
  }
  const note = page
    .getByRole("heading", {
      name: "Recordings",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await note.hover();
  await note.locator('[data-action-log="note.menu.toggle"]').click();
  await note.locator('[data-action-log="note.delete.request"]').click();
  await page.locator('[data-action-log="note.delete.confirm"]').click();
  await expect(player).toHaveCount(0);
  expect(
    await oldAudio.evaluate(
      (element: HTMLAudioElement) =>
        element.paused && !element.hasAttribute("src"),
    ),
  ).toBe(true);
  await oldAudio.dispose();
  expect(warnings).toEqual([]);
  expect(errors).toEqual([]);
});
