import { readFile } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const TRANSPARENT_SCROLL_TRACK_REGEX = /transparent|rgba\(0, 0, 0, 0\)/;

const DOWNLOAD_QUERY = /download=1/;

/**
 * Verify that a fixed modal covers the viewport, including after page scroll.
 *
 * @param page - Current page with the open media viewer.
 * @param dialog - Accessible media overlay.
 */
async function __expectViewportCoverage(page: Page, dialog: Locator) {
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  const backdrop = dialog
    .getByRole("button", {
      name: "Close preview",
      exact: true,
    })
    .and(dialog.locator('button[tabindex="-1"]'));
  await expect
    .poll(() => dialog.boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: viewport?.width,
      height: viewport?.height,
    });
  await expect
    .poll(() => backdrop.boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: viewport?.width,
      height: viewport?.height,
    });
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect
    .poll(() => dialog.boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: viewport?.width,
      height: viewport?.height,
    });
  await expect
    .poll(() => backdrop.boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: viewport?.width,
      height: viewport?.height,
    });
  expect(
    await dialog.evaluate((overlay) =>
      overlay.contains(
        document.elementFromPoint(innerWidth - 1, innerHeight - 1),
      ),
    ),
  ).toBe(true);
  await page.evaluate(() =>
    window.scrollTo({
      top: 0,
      behavior: "instant",
    }),
  );
}

test("attaches media and files, opens originals and downloads through the preview", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });
  await page.addInitScript(() => {
    Math.random = () => 0.25;
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "File attachments",
    description: null,
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Media note",
  });
  await page.goto("/en");
  const note = page
    .getByRole("heading", {
      name: "Media note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Add note item",
      exact: true,
    })
    .click();
  await note.locator('input[type="file"]').setInputFiles([
    {
      name: "sampleImage.png",
      mimeType: "image/png",
      buffer: await readFile("tests/fixtures/files/sampleImage.png"),
    },
    {
      name: "sampleVideo.mp4",
      mimeType: "video/mp4",
      buffer: await readFile("tests/fixtures/files/sampleVideo.mp4"),
    },
    {
      name: "sampleAudio.wav",
      mimeType: "audio/wav",
      buffer: await readFile("tests/fixtures/files/sampleAudio.wav"),
    },
    {
      name: "plan.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("# Original file\n"),
    },
    {
      name: "document.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
    },
  ]);
  await page
    .getByRole("dialog")
    .getByRole("button", {
      name: "Add files",
      exact: true,
    })
    .click();
  const panel = page.getByRole("complementary", {
    name: "Uploads",
    exact: true,
  });
  await expect(
    panel.getByText("Uploads · 0", {
      exact: true,
    }),
  ).toBeVisible();
  const uploadList = panel.getByRole("list");
  await expect(uploadList).toHaveCSS("scrollbar-width", "thin");
  expect(
    await uploadList.evaluate((list) => getComputedStyle(list).scrollbarColor),
  ).toMatch(TRANSPARENT_SCROLL_TRACK_REGEX);
  const overflow = await uploadList.evaluate((list) => ({
    content: list.scrollHeight,
    visible: list.clientHeight,
  }));
  expect(overflow.content).toBeGreaterThan(overflow.visible);
  await uploadList.evaluate((list) => {
    list.scrollTop = list.scrollHeight;
  });
  await expect
    .poll(() => uploadList.evaluate((list) => list.scrollTop))
    .toBeGreaterThan(0);
  const image = note.getByRole("button", {
    name: "Open sampleImage.png",
    exact: true,
  });
  const video = note.getByRole("button", {
    name: "Open sampleVideo.mp4",
    exact: true,
  });
  await expect(image.locator("img")).toBeVisible();
  await expect(video.locator("img")).toBeVisible();
  await expect(
    note.getByRole("link", {
      name: "document.pdf",
      exact: false,
    }),
  ).toHaveAttribute("target", "_blank");
  await expect(
    note.getByRole("link", {
      name: "plan.md",
      exact: false,
    }),
  ).toHaveAttribute("href", DOWNLOAD_QUERY);
  const player = note.getByRole("group", {
    name: "Play audio sampleAudio.wav",
  });
  const audio = player.locator("audio");
  await expect(audio).toHaveAttribute("preload", "none");
  await panel
    .getByRole("button", {
      name: "Collapse uploads",
    })
    .click();
  const fileItem = note
    .getByRole("link", {
      name: "plan.md",
      exact: false,
    })
    .locator("xpath=ancestor::li[1]");
  await fileItem.hover();
  await fileItem.locator('[data-action-log="noteItem.menu.toggle"]').click();
  const [menuDownload] = await Promise.all([
    page.waitForEvent("download"),
    fileItem
      .getByRole("link", {
        name: "Download",
        exact: true,
      })
      .click(),
  ]);
  expect(menuDownload.suggestedFilename()).toBe("plan.md");
  await page.keyboard.press("Escape");
  await player
    .getByRole("button", {
      name: "Play",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      audio.evaluate((element: HTMLAudioElement) => element.readyState >= 2),
    )
    .toBe(true);
  await audio.evaluate((element: HTMLAudioElement) => {
    element.pause();
    element.currentTime = 0;
  });
  await expect
    .poll(
      async () =>
        await audio.evaluate(
          (element: HTMLAudioElement) =>
            element.readyState >= 2 &&
            element.duration > 0 &&
            element.paused &&
            !element.seeking &&
            element.currentTime === 0,
        ),
    )
    .toBe(true);
  await image.focus();
  await page.keyboard.press("Enter");
  const initialViewer = page.getByRole("dialog", {
    name: "sampleImage.png",
    exact: true,
  });
  await expect(initialViewer).toHaveAttribute("aria-busy", "false");
  const geometry = await initialViewer
    .locator("section")
    .evaluate((surface) => {
      const rect = surface.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        transition: getComputedStyle(surface).transitionProperty,
      };
    });
  expect(geometry.transition).toBe("none");
  expect(geometry.width).toBeLessThanOrEqual(
    geometry.viewportWidth * (geometry.viewportWidth >= 1280 ? 0.9 : 1) + 1,
  );
  expect(geometry.height).toBeLessThanOrEqual(
    geometry.viewportHeight * (geometry.viewportWidth >= 1280 ? 0.9 : 1) + 1,
  );
  await page.keyboard.press("Escape");
  await expect(initialViewer).toHaveCount(0);
  await page.mouse.move(0, 0);
  await expect
    .poll(() =>
      panel.evaluate(
        (element) => innerHeight - element.getBoundingClientRect().bottom,
      ),
    )
    .toBe(10);
  await page.evaluate(() =>
    globalThis.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect
    .poll(() =>
      panel.evaluate(
        (element) => innerHeight - element.getBoundingClientRect().bottom,
      ),
    )
    .toBe(10);
  await page.evaluate(() =>
    globalThis.scrollTo({
      top: 0,
      behavior: "instant",
    }),
  );
  await capture(page, "attachments.png", {
    fullPage: false,
  });
  await image.click();
  let dialog = page.getByRole("dialog", {
    name: "sampleImage.png",
    exact: true,
  });
  await expect(dialog).toHaveAttribute("aria-busy", "false");
  await __expectViewportCoverage(page, dialog);
  await capture(page, "image-preview.png", {
    fullPage: false,
  });
  const download = dialog.getByRole("link", {
    name: "Download",
    exact: true,
  });
  if (!(await download.isVisible())) {
    await dialog
      .getByRole("button", {
        name: "More",
        exact: true,
      })
      .click();
  }
  const downloadEvent = page.waitForEvent("download");
  await dialog
    .getByRole("link", {
      name: "Download",
      exact: true,
    })
    .click();
  expect((await downloadEvent).suggestedFilename()).toBe("sampleImage.png");
  await dialog
    .getByRole("button", {
      name: "Close dialog",
    })
    .and(dialog.locator('button:not([tabindex="-1"])'))
    .click();
  await video.focus();
  await page.keyboard.press("Space");
  dialog = page.getByRole("dialog", {
    name: "sampleVideo.mp4",
    exact: true,
  });
  await expect(dialog).toHaveAttribute("aria-busy", "false");
  await expect
    .poll(
      async () =>
        await dialog
          .locator("video")
          .evaluate(
            (element: HTMLVideoElement) =>
              element.readyState >= 2 && !element.paused,
          ),
    )
    .toBe(true);
  // A nonzero seek avoids reusing a stale autoplay frame in Chromium's
  // compositor while keeping the video paused for the visual checkpoint.
  await dialog.locator("video").evaluate(async (element: HTMLVideoElement) => {
    element.pause();
    await new Promise<void>((resolve) => {
      const onFrame: VideoFrameRequestCallback = (_now, metadata) => {
        if (metadata.mediaTime === 0.5) {
          resolve();
        } else {
          element.requestVideoFrameCallback(onFrame);
        }
      };
      element.requestVideoFrameCallback(onFrame);
      element.currentTime = 0.5;
    });
  });
  await expect
    .poll(
      async () =>
        await dialog
          .locator("video")
          .evaluate(
            (element: HTMLVideoElement) =>
              !element.seeking &&
              element.currentTime === 0.5 &&
              element.readyState >= 2,
          ),
    )
    .toBe(true);
  await __expectViewportCoverage(page, dialog);
  await capture(page, "video-preview.png", {
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  await expect(page.locator("video")).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
