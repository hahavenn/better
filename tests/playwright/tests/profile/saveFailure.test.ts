import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("blocks writes while pending and keeps the draft after failure for retry", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Full name", {
      exact: true,
    })
    .fill("Retry name");
  await page
    .getByRole("textbox", {
      name: "About me",
      exact: true,
    })
    .fill("Keep this draft");
  let attempts = 0;
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/users/me/profile", async (route) => {
    if (route.request().method() !== "PATCH") {
      await route.continue();
      return;
    }
    attempts++;
    if (attempts > 1) {
      await route.continue();
      return;
    }
    await gate;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        statusCode: 500,
        statusMessage: "Failure",
      }),
    });
  });
  try {
    const save = page.getByRole("button", {
      name: "Save",
      exact: true,
    });
    await save.click();
    await expect(save).toBeDisabled();
    await expect(save).toHaveAttribute("aria-busy", "true");
    await expect(
      page.getByRole("button", {
        name: "Cancel",
        exact: true,
      }),
    ).toBeDisabled();
    const region = page.locator('[aria-busy="true"]').filter({
      has: page.getByRole("heading", {
        level: 2,
      }),
    });
    await expect(region).toHaveCount(1);
    expect(
      await page
        .locator("form")
        .evaluate((element) => element.closest("[inert]") !== null),
    ).toBe(true);
    expect(attempts).toBe(1);
    release?.();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Could not save changes",
    );
    await expect(
      page.getByRole("textbox", {
        name: "About me",
        exact: true,
      }),
    ).toHaveValue("Keep this draft");
    await save.click();
    await expect(
      page.getByRole("button", {
        name: "Edit",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Retry name", {
        exact: true,
      }),
    ).toBeVisible();
    expect(attempts).toBe(2);
  } finally {
    release?.();
  }
});
