import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("uploads dropped and pasted files while preserving an unsubmitted text draft", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Drop and paste",
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const note = page
    .getByRole("heading", {
      name: "Drop and paste",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await expect(note).toBeVisible();
  const dropped = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(
      new File(
        [
          "dropped bytes",
        ],
        "dropped.txt",
        {
          type: "text/plain",
        },
      ),
    );
    return data;
  });
  await page.emulateMedia({
    reducedMotion: "no-preference",
  });
  await note.dispatchEvent("dragover", {
    dataTransfer: dropped,
  });
  const outline = note.locator(':scope > svg[aria-hidden="true"]');
  await expect(outline).toBeVisible();
  await expect(outline).toHaveCSS("pointer-events", "none");
  const shape = outline.locator("rect");
  await expect(shape).toHaveCSS("stroke-dasharray", "8px, 4px");
  await expect(shape).toHaveCSS("stroke-width", "2px");
  const bounds = await outline.boundingBox();
  const cardBounds = await note.boundingBox();
  expect(bounds?.width).toBeGreaterThan(cardBounds?.width ?? 0);
  expect(bounds?.height).toBeGreaterThan(cardBounds?.height ?? 0);
  const gradient = outline.locator("foreignObject > div");
  await expect(gradient).toHaveCSS("animation-name", "loading_outline_spin");
  await expect(gradient).toHaveCSS("animation-delay", "0s");
  const firstFrame = await outline.screenshot({
    animations: "allow",
  });
  await expect
    .poll(
      () =>
        outline
          .screenshot({
            animations: "allow",
          })
          .then((frame) => frame.toString("base64")),
      {
        timeout: 1000,
        intervals: [
          50,
          100,
          200,
        ],
      },
    )
    .not.toBe(firstFrame.toString("base64"));
  await page.emulateMedia({
    reducedMotion: "reduce",
  });
  await expect(gradient).toHaveCSS("animation-name", "none");
  await expect(outline).toBeVisible();
  await outline.screenshot({
    path: test.info().outputPath("file-drop-outline.png"),
  });
  await note.dispatchEvent("drop", {
    dataTransfer: dropped,
  });
  await expect(outline).toHaveCount(0);
  await expect(
    note.getByRole("link", {
      name: "dropped.txt",
      exact: false,
    }),
  ).toBeVisible();
  await note
    .getByRole("button", {
      name: "Add note item",
      exact: true,
    })
    .click();
  const input = note.getByLabel("Enter new note item");
  await input.fill("Keep this draft");
  await input.evaluate((element) => {
    const data = new DataTransfer();
    data.items.add(
      new File(
        [
          "pasted bytes",
        ],
        "pasted.txt",
        {
          type: "text/plain",
        },
      ),
    );
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(
    note.getByRole("link", {
      name: "pasted.txt",
      exact: false,
    }),
  ).toBeVisible();
  await expect(input).toHaveValue("Keep this draft");
  await input.press("Enter");
  await expect(
    note.getByText("Keep this draft", {
      exact: true,
    }),
  ).toBeVisible();
});
