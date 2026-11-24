import { expect } from "@playwright/test";

import type { ToastData } from "~/types/toast/toast.ts";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colorsFromTokens from "~~/tests/playwright/helpers/colors.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("positions semantic toasts responsively and keeps close controls in their own palettes", async ({
  authenticated,
}) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    themePalette: "indigo",
    animationsDisabled: true,
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);

  async function __checkAppearance(type: ToastData["type"], palette: string) {
    await page.evaluate((toastType) => {
      const root = document.querySelector<HTMLElement>("#__better") as
        | (HTMLElement & {
            __vue_app__?: {
              config: {
                globalProperties: {
                  $pinia: {
                    _s: Map<
                      string,
                      {
                        show: (data: ToastData) => void;
                      }
                    >;
                  };
                };
              };
            };
          })
        | null;
      const store =
        root?.__vue_app__?.config.globalProperties.$pinia._s.get("toasts");
      if (!store) {
        throw new Error("Toast store is unavailable after hydration");
      }
      store.show({
        description: `${toastType} appearance`,
        duration: 60_000,
        type: toastType,
      });
    }, type);
    const colors = await colorsFromTokens(page, {
      active: `--plt-${palette}-bg-active`,
      background: `--plt-${palette}-bg-default`,
      focus: `--plt-${palette}-border-focus`,
      focusBackground: `--plt-${palette}-bg-focus`,
      hover: `--plt-${palette}-bg-hover`,
      text: `--plt-${palette}-text-default`,
      icon: `--plt-${palette}-icon-default`,
    });

    const toast = page.getByRole(type === "error" ? "alert" : "status").filter({
      hasText: `${type} appearance`,
    });
    const close = toast.getByRole("button", {
      name: "Close notification",
    });
    const viewport = page.viewportSize();
    if (!viewport) {
      throw new Error("Toast positioning requires a viewport");
    }
    await expect
      .poll(async () => {
        const box = await toast.boundingBox();
        if (!box) {
          return null;
        }
        return {
          bottom: Math.round(viewport.height - box.y - box.height),
          horizontal: Math.round(
            viewport.width >= 768
              ? viewport.width - box.x - box.width
              : box.x + box.width / 2 - viewport.width / 2,
          ),
        };
      })
      .toEqual({
        bottom: 10,
        horizontal: viewport.width >= 768 ? 10 : 0,
      });
    await expect(close).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    await expect(toast).toHaveCSS("color", colors.text);
    await expect(toast.locator("svg").first()).toHaveCSS("fill", colors.icon);
    await expect(close.locator("svg")).toHaveCSS("fill", colors.icon);
    await close.hover();
    await expect(close).toHaveCSS("background-color", colors.hover);
    await expect(toast).toHaveCSS("background-color", colors.background);
    await expect(toast).toHaveCSS("color", colors.text);
    await page.keyboard.press("Tab");
    await close.focus();
    await expect(close).toHaveCSS("outline-style", "solid");
    await expect(close).toHaveCSS("outline-color", colors.focus);
    await expect(close).toHaveCSS("background-color", colors.focusBackground);
    await close.blur();
    await page.mouse.down();
    await expect(close).toHaveCSS("background-color", colors.active);
    await page.mouse.up();
    await expect(toast).toHaveCount(0);
    await page.mouse.move(0, 0);
  }

  await __checkAppearance("success", "green");
  await __checkAppearance("info", "cyan");
  await __checkAppearance("warning", "amber");
  await __checkAppearance("error", "red");
});
