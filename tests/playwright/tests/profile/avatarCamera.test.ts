import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const EDITOR_TITLE = /^Edit(?: photo)?$/;
test("captures a camera frame, releases the source before editing and cancels the draft", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  await page.addInitScript(() => {
    Reflect.set(globalThis, "avatarCameraStopped", 0);
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      configurable: true,
      value: () => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("No canvas");
        }
        context.fillStyle = "#4488aa";
        context.fillRect(0, 0, 640, 480);
        const stream = canvas.captureStream(1);
        for (const track of stream.getTracks()) {
          const stop = track.stop.bind(track);
          track.stop = () => {
            Reflect.set(
              globalThis,
              "avatarCameraStopped",
              Reflect.get(globalThis, "avatarCameraStopped") + 1,
            );
            stop();
            canvas.width = 0;
            canvas.height = 0;
          };
        }
        return Promise.resolve(stream);
      },
    });
  });
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await page.locator('[data-action-log="profile.avatar.menu.open"]').click();
  await page.locator('[data-action-log="profile.avatar.camera.open"]').click();
  const camera = page.getByRole("dialog", {
    name: "Take profile photo",
    exact: true,
  });
  const take = camera.getByRole("button", {
    name: "Take photo",
    exact: true,
  });
  await expect(camera.locator("video")).toHaveJSProperty("videoWidth", 640);
  await take.click();
  const editor = page.getByRole("dialog", {
    name: EDITOR_TITLE,
  });
  await expect(
    editor.getByRole("button", {
      name: "Apply",
      exact: true,
    }),
  ).toBeEnabled();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "avatarCameraStopped")),
  ).toBe(1);
  await editor
    .getByRole("button", {
      name: "Apply",
      exact: true,
    })
    .click();
  await expect(editor).toBeHidden();
  await page
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();
  expect((await UserProfilesHelper.get(Cookie)).avatar).toBeNull();
});
