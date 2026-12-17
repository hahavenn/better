import { expect } from "@playwright/test";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import visual from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ADMIN_URL_REGEX = /\/ru\/admin$/;

test(
  "opens localized administration with responsive navigation and a wrapped long title",
  {
    tag: [
      "@admin",
    ],
  },
  async ({ authenticated, context }, testInfo) => {
    const { page, user } = authenticated;
    await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
    await context.addCookies([
      {
        name: "i18n_redirected",
        value: "ru",
        url: String(testInfo.project.use.baseURL),
      },
    ]);
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(ADMIN_URL_REGEX);
    await waitForNuxtHydration(page);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Обзор",
        exact: true,
      }),
    ).toBeVisible();
    const isDesktop = (page.viewportSize()?.width ?? 0) >= 1280;
    if (isDesktop) {
      const title = page.getByRole("heading", {
        level: 1,
        name: "Администрирование",
        exact: true,
      });
      const geometry = await title.evaluate((element) => {
        const sidebar = element.closest("aside");
        if (!sidebar) {
          throw new Error("Sidebar heading must belong to an aside");
        }
        const range = document.createRange();
        range.selectNodeContents(element);
        return {
          boundary: sidebar.getBoundingClientRect().right,
          rects: Array.from(range.getClientRects()).map((rect) => ({
            right: rect.right,
            top: rect.top,
          })),
        };
      });
      expect(
        geometry.rects.every((rect) => rect.right <= geometry.boundary + 1),
      ).toBe(true);
      expect(
        new Set(geometry.rects.map((rect) => rect.top)).size,
      ).toBeGreaterThan(1);
    } else {
      const trigger = page.getByRole("button", {
        name: "Обзор",
        exact: true,
      });
      await trigger.click();
      await page
        .getByRole("navigation", {
          name: "Разделы администрирования",
        })
        .getByRole("link", {
          name: "Обзор",
          exact: true,
        })
        .click();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await page.locator('[data-action-log="app.menu.toggle"]').click();
    }
    await expect(
      page.locator('[data-action-log="admin.open"]:visible'),
    ).toHaveAttribute("href", "/ru/admin");
    if (!isDesktop) {
      await page.keyboard.press("Escape");
    }
    await visual(page, "admin-overview.png");
    await page.reload();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Обзор",
        exact: true,
      }),
    ).toBeVisible();
    await page.goto("/en/admin");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Overview",
        exact: true,
      }),
    ).toBeVisible();
  },
);
