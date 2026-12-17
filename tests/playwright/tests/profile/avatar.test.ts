import { crc32 } from "node:zlib";
import { expect } from "@playwright/test";

import png from "~~/tests/helpers/files/__png.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;

test(
  "saves a bounded avatar from a large input, survives retry and reload, and cancels or saves deletion",
  {
    tag: "@profile",
  },
  async ({ authenticated }, testInfo) => {
    const { page, Cookie } = authenticated;
    await page.goto("/en/profile");
    await waitForNuxtHydration(page);
    const edit = page.getByRole("button", {
      name: "Edit",
      exact: true,
    });
    await edit.click();
    await expect(
      page.getByRole("textbox", {
        name: "Full name",
        exact: true,
      }),
    ).not.toBeFocused();
    await page.locator('[data-action-log="profile.avatar.menu.open"]').click();
    const chooser = page.waitForEvent("filechooser");
    await page.locator('[data-action-log="profile.avatar.choose"]').click();
    // A valid ancillary chunk proves the original has no arbitrary 20 MB gate.
    const original = png(2400, 1600);
    const text = Buffer.alloc(21_000_012, 65);
    text.writeUInt32BE(21_000_000);
    text.write("tEXt", 4, "ascii");
    text[9] = 0;
    text.writeUInt32BE(crc32(text.subarray(4, -4)), text.length - 4);
    const source = Buffer.concat([
      original.subarray(0, 33),
      text,
      original.subarray(33),
    ]);
    await (await chooser).setFiles({
      name: "large-original.png",
      mimeType: "image/png",
      buffer: source,
    });
    const editor = page.getByRole("dialog", {
      name: EDITOR_TITLE,
      exact: true,
    });
    await expect(
      editor.getByRole("button", {
        name: "Crop",
        exact: true,
        pressed: true,
      }),
    ).toBeEnabled();
    const mask = editor.locator("mask rect").last();
    expect(
      await mask.evaluate(
        (el) =>
          Number(el.getAttribute("rx")) / Number(el.getAttribute("width")),
      ),
    ).toBeCloseTo(0.2);
    await expect(mask).toHaveCSS("transition-duration", "0s");
    await editor
      .getByRole("button", {
        name: "Apply",
        exact: true,
      })
      .click();
    await expect(editor).toBeHidden();
    expect((await UserProfilesHelper.get(Cookie)).avatar).toBeNull();
    const save = page.getByRole("button", {
      name: "Save",
      exact: true,
    });
    await page.route("**/api/users/me/profile", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({
            status: 500,
            contentType: "application/json",
            body: '{"statusCode":500}',
          })
        : route.continue(),
    );
    await save.click();
    await expect(
      page.getByRole("alert").filter({
        hasText: "Could not save changes",
      }),
    ).toContainText("Could not save changes");
    await page.unroute("**/api/users/me/profile");
    await save.click();
    await expect(edit).toBeVisible();
    const saved = (await UserProfilesHelper.get(Cookie)).avatar;
    expect(saved).toMatchObject({
      width: 1024,
      height: 1024,
    });
    await page.reload();
    await waitForNuxtHydration(page);
    const avatar = page.getByRole("img", {
      name: "Profile photo",
      exact: true,
    });
    await expect(avatar.locator("img")).toBeVisible();
    await expect(avatar).toHaveCSS("border-radius", "20%");
    const pixels = await avatar
      .locator("img")
      .evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        try {
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Missing avatar inspection canvas");
          }
          context.drawImage(image, 0, 0);
          return [
            Array.from(context.getImageData(0, 0, 1, 1).data),
            Array.from(
              context.getImageData(canvas.width - 1, canvas.height - 1, 1, 1)
                .data,
            ),
          ];
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      });
    // The translucent source stays intact even in corners hidden by the CSS mask.
    expect(pixels).toEqual([
      [
        128,
        128,
        128,
        128,
      ],
      [
        128,
        128,
        128,
        128,
      ],
    ]);
    const rendered = await page.request.get("/en");
    expect(rendered.status()).toBe(200);
    expect(await rendered.text()).toContain(
      `src="/api/users/me/avatar/${saved?.id}"`,
    );
    await avatar.screenshot({
      path: testInfo.outputPath("profile-avatar-review.png"),
    });
    await expect.soft(avatar).toHaveScreenshot("profile-avatar.png");
    await edit.click();
    await page.locator('[data-action-log="profile.avatar.menu.open"]').click();
    await page
      .getByRole("button", {
        name: "Delete photo",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();
    expect((await UserProfilesHelper.get(Cookie)).avatar).toEqual(saved);
    await expect(avatar.locator("img")).toBeVisible();
    await edit.click();
    await page.locator('[data-action-log="profile.avatar.menu.open"]').click();
    await page
      .getByRole("button", {
        name: "Delete photo",
        exact: true,
      })
      .click();
    await save.click();
    await expect(edit).toBeVisible();
    expect((await UserProfilesHelper.get(Cookie)).avatar).toBeNull();
    await expect(avatar.locator("img")).toHaveCount(0);
  },
);
