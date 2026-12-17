import { expect } from "@playwright/test";

import type { StorageOverview } from "~~/shared/types/storage.js";

import { STORAGE_ENDPOINT } from "~~/shared/constants/storage.js";
import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("administers storage with responsive statistics, keyboard units and one password-confirmed mutation", {
  tag: [
    "@admin",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie, password, user } = authenticated;
  await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
  const initialResponse = await ApiHelper.fetch(STORAGE_ENDPOINT, {
    headers: {
      Cookie,
    },
  });
  expect(initialResponse.status).toBe(200);
  const initial: StorageOverview = await initialResponse.json();
  try {
    await page.goto("/en/admin/storage");
    const table = page.getByRole("table", {
      name: "Disk space",
    });
    await expect(table).toBeVisible();
    const uploadsBounds = await page.locator("#storage-uploads").boundingBox();
    const diskBounds = await page.locator("#storage-disk-space").boundingBox();
    if (!(uploadsBounds && diskBounds)) {
      throw new Error("Storage subsections missing");
    }
    const sectionGap = (page.viewportSize()?.width ?? 0) >= 1280 ? 32 : 28;
    expect(diskBounds.y - uploadsBounds.y - uploadsBounds.height).toBeCloseTo(
      sectionGap * 2 + 2,
      0,
    );
    const gb = page.getByRole("radio", {
      name: "GB",
      exact: true,
    });
    const mb = page.getByRole("radio", {
      name: "MB",
      exact: true,
    });
    await gb.focus();
    await gb.press("ArrowRight");
    await expect(mb).toBeChecked();
    await expect(table.getByRole("cell").first()).toContainText("MB");
    const lineCounts = await table.getByRole("cell").evaluateAll((elements) =>
      elements.map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      }),
    );
    expect(lineCounts.every((count) => count === 1)).toBe(true);
    const fields = page.getByRole("spinbutton");
    const reserve = fields.nth(1);
    const quota = fields.nth(2);
    const bounds = await reserve.boundingBox();
    const quotaBounds = await quota.boundingBox();
    expect(bounds).not.toBeNull();
    expect(quotaBounds).not.toBeNull();
    if ((page.viewportSize()?.width ?? 0) < 768) {
      expect(quotaBounds?.y).toBeGreaterThan(bounds?.y ?? 0);
    } else {
      expect(quotaBounds?.y).toBe(bounds?.y);
    }
    await fields.first().fill("101");
    await page
      .getByRole("button", {
        name: "Save",
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Save storage settings",
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("table")).toContainText("0.101 GB");
    await dialog
      .getByLabel("Current password", {
        exact: true,
      })
      .fill("incorrect-password");
    await dialog
      .getByRole("button", {
        name: "Save",
        exact: true,
      })
      .click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expect(
      dialog.getByLabel("Current password", {
        exact: true,
      }),
    ).toHaveValue("");
    await dialog
      .getByLabel("Current password", {
        exact: true,
      })
      .fill(password);
    const mutation = page.waitForRequest(
      (request) =>
        request.url().endsWith(STORAGE_ENDPOINT) &&
        request.method() === "PATCH",
    );
    await dialog
      .getByRole("button", {
        name: "Save",
        exact: true,
      })
      .click();
    expect((await mutation).postDataJSON()).toMatchObject({
      password,
      revision: initial.settings.revision,
      maxFileBytes: 101_000_000,
    });
    await expect(dialog).toBeHidden();
    await expect(fields.first()).toHaveValue("101");
  } finally {
    const response = await ApiHelper.fetch(STORAGE_ENDPOINT, {
      headers: {
        Cookie,
      },
    });
    const latest: StorageOverview = await response.json();
    const restored = await ApiHelper.fetch(STORAGE_ENDPOINT, {
      method: "PATCH",
      headers: {
        Cookie,
      },
      body: JSON.stringify({
        ...initial.settings,
        revision: latest.settings.revision,
        password,
      }),
    });
    expect(restored.status).toBe(200);
  }
});
