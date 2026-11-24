import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps a 2px gradient while saving and restores selection and focus after failure", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    themePalette: "blue",
    animationsDisabled: true,
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const trigger = page.getByRole("button", {
    name: "Choose theme color: Blue",
    exact: true,
  });
  await trigger.click();
  const picker = page.getByRole("dialog", {
    name: "Theme color",
    exact: true,
  });
  const panel = page.locator(
    `[id="${await trigger.getAttribute("aria-controls")}"]`,
  );
  const before = await panel.boundingBox();
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route("**/api/users/me/settings", async (route) => {
    if (route.request().method() !== "PATCH") {
      return route.continue();
    }
    requests += 1;
    await gate;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        statusCode: 500,
        message: "Palette save failed",
      }),
    });
  });
  await picker
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  await expect(panel).toHaveAttribute("aria-busy", "true");
  await expect(
    picker.getByRole("button", {
      name: "Red",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(
    picker.getByRole("checkbox", {
      name: "Random",
      exact: true,
    }),
  ).toBeDisabled();
  const outline = await panel.evaluate((element) => {
    const style = getComputedStyle(element, "::after");
    return {
      padding: style.paddingTop,
      image: style.backgroundImage,
      border: getComputedStyle(element).borderTopWidth,
    };
  });
  expect(outline.padding).toBe("2px");
  expect(outline.border).toBe("2px");
  expect(outline.image).toContain("conic-gradient");
  expect(await panel.boundingBox()).toEqual(before);
  await picker
    .getByRole("button", {
      name: "Red",
      exact: true,
    })
    .dispatchEvent("click");
  expect(requests).toBe(1);
  release?.();
  await expect(trigger).toBeVisible();
  await expect(
    picker.getByRole("button", {
      name: "Blue",
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    picker.getByRole("button", {
      name: "Blue",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toHaveAttribute("aria-busy", "false");
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .themePalette,
  ).toBe("blue");
  await page.unroute("**/api/users/me/settings");
  await picker
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Choose theme color: Forest",
      exact: true,
    }),
  ).toBeFocused();
  await expect(picker).toBeHidden();
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .themePalette,
  ).toBe("forest");
});
