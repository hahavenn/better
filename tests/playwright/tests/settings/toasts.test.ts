import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const SUCCESS_TOASTS_NAME = "Show notifications about successful operations";

test("does not show success toasts after they are disabled", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Toast settings space",
      }),
    ],
    Cookie,
  );
  await page.goto("/en/settings/notifications");
  await waitForNuxtHydration(page);
  const checkbox = page.getByRole("checkbox", {
    name: SUCCESS_TOASTS_NAME,
  });
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
  const updateResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "PATCH" &&
      response.url().endsWith("/api/users/me/settings"),
  );
  await checkbox.click();
  expect((await updateResponsePromise).status()).toBe(200);
  await expect(checkbox).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(checkbox).toHaveAttribute("aria-checked", "false");
  await page.goto("/en");
  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Delete space",
      exact: true,
    })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", {
      name: "Delete",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Toast settings space",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Space deleted", {
      exact: true,
    }),
  ).toHaveCount(0);
});
