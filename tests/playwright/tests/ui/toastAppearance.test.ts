import { expect } from "@playwright/test";

import type { ToastData } from "~/types/toast/toast.ts";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("positions toasts responsively and matches close button shades to their backgrounds", async ({
  page,
}) => {
  await page.goto("/en/auth");
  await waitForNuxtHydration(page);

  async function __checkAppearance(
    type: ToastData["type"],
    light: string,
    dark: string,
  ) {
    const colors = await page.evaluate(
      ({ type: toastType, background }) => {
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

        const probe = document.createElement("span");
        probe.style.transition = "none";
        document.body.append(probe);
        const resolve = (value: string) => {
          probe.style.backgroundColor = value;
          return getComputedStyle(probe).backgroundColor;
        };
        const result = {
          active: resolve(
            `color-mix(in srgb, ${background}, var(--plt-neutral-text-default) 20%)`,
          ),
          background: resolve(background),
          focus: resolve("var(--plt-neutral-border-focus)"),
          hover: resolve(
            `color-mix(in srgb, ${background}, var(--plt-neutral-text-default) 10%)`,
          ),
          text: resolve("var(--plt-neutral-text-default)"),
        };
        probe.remove();
        return result;
      },
      {
        type,
        background:
          test.info().project.use.colorScheme === "dark" ? dark : light,
      },
    );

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

    await close.hover();
    await expect(close).toHaveCSS("background-color", colors.hover);
    await expect(toast).toHaveCSS("background-color", colors.background);
    await expect(toast).toHaveCSS("color", colors.text);
    await close.focus();
    await expect(close).toHaveCSS("outline-style", "solid");
    await expect(close).toHaveCSS("outline-color", colors.focus);
    await page.mouse.down();
    await expect(close).toHaveCSS("background-color", colors.active);
    await page.mouse.up();
    await expect(toast).toHaveCount(0);
    await page.mouse.move(0, 0);
  }

  await __checkAppearance("success", "#a5d6a7", "#1b5e20");
  await __checkAppearance("info", "#90caf9", "#0d47a1");
  await __checkAppearance("warning", "#ffe082", "#7a4f00");
  await __checkAppearance("error", "#ef9a9a", "#b71c1c");
});
