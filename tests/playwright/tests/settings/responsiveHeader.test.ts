import { expect } from "@playwright/test";

import { DESKTOP_BREAKPOINT } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps the responsive header menu above the settings selector", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  const mobileNavigation = page.getByRole("button", {
    name: "Settings: Account",
  });
  if ((page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT) {
    await expect(mobileNavigation).toBeHidden();
    return;
  }
  const menuTrigger = page.locator('[data-action-log="app.menu.toggle"]');
  await menuTrigger.click();
  const panelId = await menuTrigger.getAttribute("aria-controls");
  if (!panelId) {
    throw new Error("Header menu trigger must control a dropdown panel");
  }
  const menuPanel = page.locator(`#${panelId}`);
  await expect(menuPanel).toBeVisible();
  const menuIsOnTop = await menuPanel.evaluate(
    (panel, navigation) => {
      if (!(navigation instanceof HTMLElement)) {
        return false;
      }
      const panelRect = panel.getBoundingClientRect();
      const navigationRect = navigation.getBoundingClientRect();
      const left = Math.max(panelRect.left, navigationRect.left);
      const right = Math.min(panelRect.right, navigationRect.right);
      const top = Math.max(panelRect.top, navigationRect.top);
      const bottom = Math.min(panelRect.bottom, navigationRect.bottom);
      if (left >= right || top >= bottom) {
        return false;
      }
      const topElement = document.elementFromPoint(
        left + (right - left) / 2,
        top + (bottom - top) / 2,
      );
      return topElement !== null && panel.contains(topElement);
    },
    await mobileNavigation.elementHandle(),
  );
  expect(menuIsOnTop).toBe(true);
});
