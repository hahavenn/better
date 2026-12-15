import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("chooses palettes and random mode by keyboard with restored focus", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const trigger = page.getByRole("button", {
    name: "Choose theme color: Neutral",
    exact: true,
  });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
  await trigger.focus();
  await trigger.press("Enter");
  const picker = page.getByRole("dialog", {
    name: "Theme color",
    exact: true,
  });
  await expect(
    picker.getByRole("button", {
      name: "Neutral",
      exact: true,
    }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    picker.getByRole("button", {
      name: "Magenta",
      exact: true,
    }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  const magenta = page.getByRole("button", {
    name: "Choose theme color: Magenta",
    exact: true,
  });
  await expect(magenta).toBeFocused();
  await magenta.press("Space");
  await expect(
    picker.getByRole("button", {
      name: "Magenta",
      exact: true,
    }),
  ).toBeFocused();
  await (await picker.getByRole("button").all()).reduce(
    async (previous, option) => {
      const afterSelected = await previous;
      if (afterSelected) {
        await page.keyboard.press("Tab");
        await expect(option).toBeFocused();
      }
      return (
        afterSelected || (await option.getAttribute("aria-pressed")) === "true"
      );
    },
    Promise.resolve(false),
  );
  await page.keyboard.press("Tab");
  await expect(
    picker.getByRole("checkbox", {
      name: "Random",
      exact: true,
    }),
  ).toBeFocused();
  await page.keyboard.press("Space");
  const random = page.getByRole("button", {
    name: "Choose theme color: Random",
    exact: true,
  });
  await expect(random).toBeFocused();
  await random.press("Enter");
  await expect(
    picker.getByRole("checkbox", {
      name: "Random",
      exact: true,
    }),
  ).toBeFocused();
  await page.keyboard.press("Space");
  await expect(magenta).toBeFocused();
  await magenta.press("Enter");
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();
  await expect(magenta).toBeFocused();
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .themePalette,
  ).toBe("magenta");
});
