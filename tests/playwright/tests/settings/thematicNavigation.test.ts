import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import {
  DESKTOP_BREAKPOINT,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("themes navigation, anchor markers and profile editing while preserving logout red", {
  tag: [
    "@settings",
    "@profile",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
    themePalette: "indigo",
  });
  await page.goto("/en/settings/account#change-password");
  await waitForNuxtHydration(page);
  const expected = await colors(page, {
    text: "--plt-indigo-text-default",
    border: "--plt-indigo-border-default",
    active: "--plt-indigo-border-active",
    hover: "--plt-indigo-text-hover",
    hoverFill: "--plt-indigo-bg-hover",
    activeFill: "--plt-indigo-bg-active",
    focusFill: "--plt-indigo-bg-focus",
    red: "--plt-red-text-default",
    surface: "--surface-default",
    green: "--plt-green-bg-default",
    amberFill: "--plt-amber-bg-default",
    amberText: "--plt-amber-text-default",
    amberBorder: "--plt-amber-border-focus",
    cyanFill: "--plt-cyan-bg-default",
    cyanBorder: "--plt-cyan-border-focus",
    cyanText: "--plt-cyan-text-default",
  });
  const navigation = page.getByRole("navigation", {
    name: "Settings sections",
  });
  const mobile = (page.viewportSize()?.width ?? 0) < DESKTOP_BREAKPOINT;
  const trigger = page.getByRole("button", {
    name: "Settings: Account",
    exact: true,
  });
  if (mobile) {
    await expect(trigger).toHaveCSS("border-top-color", expected.border);
    if (test.info().project.use.colorScheme === "light") {
      await expect(trigger).toHaveCSS("background-color", expected.surface);
    }
    await expect(trigger.locator("svg").last()).toHaveCSS(
      "fill",
      expected.text,
    );
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger.locator("svg").last()).toHaveCSS(
      "fill",
      expected.hover,
    );
  } else {
    const language = page.getByRole("banner").getByRole("combobox", {
      name: "Select language",
      exact: true,
    });
    const captionBounds = await language
      .getByText("English", {
        exact: true,
      })
      .filter({
        visible: true,
      })
      .boundingBox();
    const arrowBounds = await language
      .locator(".toggle_icon svg")
      .boundingBox();
    if (!(captionBounds && arrowBounds)) {
      throw new Error("Language caption and arrow must be visible");
    }
    const arrowGap = arrowBounds.x - (captionBounds.x + captionBounds.width);
    expect(arrowGap).toBeGreaterThanOrEqual(0);
    expect(arrowGap).toBeLessThanOrEqual(8);
    await page.mouse.move(0, 0);
    await expect(language).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(language).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await language.hover();
    await expect(language).toHaveCSS("background-color", expected.hoverFill);
    await page.mouse.down();
    await expect(language).toHaveCSS("background-color", expected.activeFill);
    await page.mouse.up();
    await expect(language).toHaveAttribute("aria-expanded", "true");
    await expect(language.getByRole("listbox")).toHaveCSS(
      "background-color",
      expected.surface,
    );
    await Promise.all(
      [
        "English",
        "Русский",
      ].map(async (name) => {
        const option = language.getByRole("option", {
          name,
          exact: true,
        });
        await expect(option).toBeVisible();
        expect(
          await option
            .getByText(name, {
              exact: true,
            })
            .evaluate((caption) => caption.scrollWidth <= caption.clientWidth),
        ).toBe(true);
      }),
    );
    await page.keyboard.press("Escape");
    await page.mouse.move(0, 0);
    await language.blur();
    await expect(language).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.keyboard.press("Tab");
    await language.focus();
    await expect(language).toBeFocused();
    await expect(language).toHaveCSS("background-color", expected.focusFill);
    await language.blur();
    await expect(language).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  await expect(
    navigation.getByRole("link", {
      name: "Change password",
      exact: true,
    }),
  ).toHaveCSS("border-inline-start-color", expected.active);
  if (mobile) {
    await page.keyboard.press("Escape");
  }
  const save = page.locator('[data-action-log="user.username.change"]');
  await expect(save).toHaveCSS("background-color", expected.green);

  const warning = page.getByRole("status").filter({
    hasText: "Be sure to save your new username.",
  });
  await expect(warning.locator(".surface")).toHaveCSS(
    "background-color",
    expected.amberFill,
  );
  await expect(warning.locator(".surface")).toHaveCSS(
    "border-top-color",
    expected.amberBorder,
  );
  await expect(warning.locator(".surface")).toHaveCSS(
    "border-top-width",
    "2px",
  );
  await expect(warning.getByRole("list")).toHaveCSS(
    "color",
    expected.amberText,
  );
  if (mobile) {
    await page.locator('[data-action-log="app.menu.toggle"]').click();
    const logout = page.getByRole("button", {
      name: "Log out",
      exact: true,
    });
    await page.mouse.move(0, 0);
    await expect(logout).toHaveCSS("color", expected.red);
    const settingsLink = page.getByRole("banner").getByRole("link", {
      name: "Go to settings",
      exact: true,
    });
    await expect(settingsLink).toHaveCSS("color", expected.text);
    await expect(settingsLink.locator("svg")).toHaveCSS("fill", expected.text);
  }
  await page.goto("/en/settings/notifications");
  const info = page.getByRole("status").filter({
    hasText: "Warnings and error messages are always shown.",
  });
  await expect(info.locator(".surface")).toHaveCSS(
    "background-color",
    expected.cyanFill,
  );
  await expect(info.locator(".surface")).toHaveCSS(
    "border-top-color",
    expected.cyanBorder,
  );
  await expect(info.locator(".surface")).toHaveCSS("border-top-width", "2px");
  await expect(
    info.getByText("Warnings and error messages are always shown.", {
      exact: true,
    }),
  ).toHaveCSS("color", expected.cyanText);
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  const edit = page.getByRole("button", {
    name: "Edit",
    exact: true,
  });
  await page.mouse.move(0, 0);
  await expect(edit).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(edit).toHaveCSS("border-top-color", expected.border);
  if (mobile) {
    await page
      .getByRole("button", {
        name: "Profile",
        exact: true,
      })
      .click();
    const logout = page.getByRole("button", {
      name: "Log out",
      exact: true,
    });
    await page.mouse.move(0, 0);
    await expect(logout).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(logout).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(logout).toHaveCSS("color", expected.red);
  }

  await page.goto("/en");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  const type = page.getByRole("combobox", {
    name: "Type",
    exact: true,
  });
  await expect(type).toHaveCSS("background-color", expected.surface);
  await type.hover();
  await expect(type).toHaveCSS("background-color", expected.surface);
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await type.focus();
  await expect(type).toBeFocused();
  await expect(type).toHaveCSS("background-color", expected.surface);
});
