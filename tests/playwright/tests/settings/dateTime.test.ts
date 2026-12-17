import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import subsectionGap from "~~/tests/playwright/helpers/subsectionGap.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HYDRATION_MISMATCH_REGEX = /hydration.*mismatch/i;

test("saves independent date/time preferences and applies them to profile and space dates", {
  tag: [
    "@settings",
    "@profile",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie, user } = authenticated;
  const mismatches: string[] = [];
  page.on("console", (message) => {
    if (HYDRATION_MISMATCH_REGEX.test(message.text())) {
      mismatches.push(message.text());
    }
  });
  await page.clock.setFixedTime(new Date("2026-11-22T12:05:00.000Z"));
  await UserProfilesHelper.update(Cookie, UserProfilesHelper.createBaseData());
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
  });
  await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        name: "Calendar preferences",
        createdAt: "2026-11-21T22:05:42.000Z",
        updatedAt: "2026-11-21T22:05:42.000Z",
      }),
    ],
    Cookie,
  );
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  expect(mismatches).toEqual([]);
  async function select(label: string, name: string) {
    await page
      .getByRole("combobox", {
        name: label,
        exact: true,
      })
      .click();
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().endsWith("/api/users/me/settings"),
    );
    await page
      .getByRole("option", {
        name,
        exact: true,
      })
      .click();
    expect((await saved).status()).toBe(200);
    await expect(
      page.getByRole("combobox", {
        name: label,
        exact: true,
      }),
    ).not.toHaveAttribute("aria-disabled", "true");
  }
  await select("Date format", "2006-11-22");
  await select("Time format", "AM/PM (6:05 PM)");
  await select("First day of the week", "Monday");
  await select("Time zone", "Asia/Tokyo");
  const seconds = page.getByRole("checkbox", {
    name: "Show seconds",
    exact: true,
  });
  await seconds.click();
  await expect(seconds).toHaveAttribute("aria-checked", "true");
  const relative = page.getByRole("checkbox", {
    name: "Show relative labels (today, yesterday, 3 days ago and other labels next to the exact date)",
    exact: true,
  });
  await relative.click();
  await expect(relative).toHaveAttribute("aria-checked", "false");
  await expect(relative).not.toHaveAttribute("aria-disabled", "true");
  await page.reload();
  await waitForNuxtHydration(page);
  const stored = await (
    await page.request.get("/api/users/me/settings")
  ).json();
  expect(stored).toMatchObject({
    dateFormat: "yyyy-MM-dd",
    timeFormat: "12h",
    timeSecondsEnabled: true,
    relativeDatesEnabled: false,
    timeZone: "Asia/Tokyo",
    weekStartsOn: "monday",
  });
  const date = await page
    .getByRole("combobox", {
      name: "Date format",
      exact: true,
    })
    .boundingBox();
  const week = await page
    .getByRole("combobox", {
      name: "First day of the week",
      exact: true,
    })
    .boundingBox();
  if (!(date && week)) {
    throw new Error("Preference controls are missing");
  }
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    expect(week.y).toBeCloseTo(date.y, 0);
    expect(week.x).toBeGreaterThan(date.x + date.width);
  } else {
    expect(week.y).toBeGreaterThan(date.y);
    expect(week.x).toBeCloseTo(date.x, 0);
  }
  await page.evaluate(() => globalThis.scrollTo(0, 0));
  await capture(page, "date-time-settings.png");
  await subsectionGap(
    page.locator("#animations"),
    page.locator("#date-time"),
    true,
  );
  await page.goto("/en/profile");
  await expect(page.locator('time[datetime="2000-02-29"]')).toHaveText(
    "2000-02-29",
  );
  await page.goto("/en");
  await page
    .getByRole("button", {
      name: "Space actions",
      exact: true,
    })
    .click();
  const timestamps = page.locator('time[datetime="2026-11-21T22:05:42.000Z"]');
  await expect(timestamps).toHaveCount(2);
  await expect(timestamps.first()).toHaveText("2026-11-22 at 7:05:42 AM");
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  await select("Time zone", "America/New_York");
  await relative.click();
  await expect(relative).toHaveAttribute("aria-checked", "true");
  await expect(relative).not.toHaveAttribute("aria-disabled", "true");
  await page.goto("/en");
  await page
    .getByRole("button", {
      name: "Space actions",
      exact: true,
    })
    .click();
  await expect(timestamps.first()).toHaveText(
    "2026-11-21 at 5:05:42 PM (yesterday)",
  );
  expect(mismatches).toEqual([]);
});
