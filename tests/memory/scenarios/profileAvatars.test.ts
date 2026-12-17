import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import objectUrlCount from "../helpers/objectUrlCount.js";

import { test } from "../fixtures.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;

test("releases avatar editor bitmaps and draft object URLs across balanced open/cancel cycles", {
  tag: "@profile",
}, async ({ authenticated, checkMemory }) => {
  const { page } = authenticated;
  const source = (
    await readFile("tests/fixtures/files/sampleImage.png")
  ).toString("base64");
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await expect.poll(() => objectUrlCount(page)).toBe(0);
  await checkMemory(async () => {
    await page
      .getByRole("button", {
        name: "Edit",
        exact: true,
      })
      .click();
    await page.locator('[data-action-log="profile.avatar.menu.open"]').click();
    await page.locator('[data-action-log="profile.avatar.choose"]').click();
    await page
      .locator('input[type="file"]')
      .evaluate((input: HTMLInputElement, encoded) => {
        // Native selection avoids automation retaining detached file inputs.
        const selection = new DataTransfer();
        selection.items.add(
          new File(
            [
              Uint8Array.from(atob(encoded), (character) =>
                character.charCodeAt(0),
              ),
            ],
            "avatar.png",
            {
              type: "image/png",
            },
          ),
        );
        input.files = selection.files;
        input.dispatchEvent(
          new Event("change", {
            bubbles: true,
          }),
        );
      }, source);
    const editor = page.getByRole("dialog", {
      name: EDITOR_TITLE,
    });
    await expect(
      editor.getByRole("button", {
        name: "Apply",
        exact: true,
      }),
    ).toBeEnabled();
    await editor
      .getByRole("button", {
        name: "Apply",
        exact: true,
      })
      .click();
    await expect(editor).toBeHidden();
    await expect.poll(() => objectUrlCount(page)).toBe(1);
    await page
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();
    await expect.poll(() => objectUrlCount(page)).toBe(0);
    await expect(
      page.getByRole("button", {
        name: "Edit",
        exact: true,
      }),
    ).toBeVisible();
  });
});
