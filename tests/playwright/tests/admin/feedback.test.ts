import { expect } from "@playwright/test";

import { ADMIN_ENDPOINTS } from "~~/shared/constants/admin.js";
import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("enables feedback, submits a suggestion and resolves it in administration", {
  tag: [
    "@admin",
    "@error-reports",
  ],
}, async ({ authenticated }) => {
  const { page, user, Cookie } = authenticated;
  await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
  await page.goto("/en/admin/reports");
  const toggle = page.locator(
    '[data-action-log="admin.reports.toggleFeedback"]',
  );
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  try {
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.reload();
    if ((page.viewportSize()?.width ?? 0) < 1280) {
      await page.locator('[data-action-log="app.menu.toggle"]').click();
    }
    await page
      .getByRole("button", {
        name: "Send feedback",
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByText("Suggestion", {
        exact: true,
      })
      .click();
    await expect(
      dialog.getByRole("radio", {
        name: "Suggestion",
      }),
    ).toBeChecked();
    const message = `Suggestion ${ApiHelper.generate()}`;
    await dialog
      .getByRole("textbox", {
        name: "Description",
      })
      .fill(message);
    await dialog
      .getByRole("button", {
        name: "Send",
        exact: true,
      })
      .click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    const report = page.getByRole("article").filter({
      hasText: message,
    });
    await expect(report).toBeVisible();
    await report
      .getByRole("button", {
        name: "Open",
        exact: true,
      })
      .click();
    await expect(
      dialog.getByText("Suggestion", {
        exact: true,
      }),
    ).toBeVisible();
    await dialog.getByRole("combobox").click();
    await page
      .getByRole("option", {
        name: "Resolved",
        exact: true,
      })
      .click();
    await expect(dialog.getByRole("combobox")).toContainText("Resolved");
    await expect(
      dialog.getByRole("button", {
        name: "Close dialog",
      }),
    ).toBeEnabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.reload();
    await expect(
      report.getByText("Resolved", {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    const restored = await ApiHelper.fetch(ADMIN_ENDPOINTS.reportSettings, {
      headers: {
        Cookie,
      },
      method: "PATCH",
      body: JSON.stringify({
        enabled: false,
      }),
    });
    expect(restored.status).toBe(200);
  }
});
