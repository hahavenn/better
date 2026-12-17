import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import subsectionGap from "~~/tests/playwright/helpers/subsectionGap.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("edits a masked birthday and uses unclipped calendar menus with keyboard focus", {
  tag: [
    "@profile",
    "@settings",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  await page.clock.setFixedTime(new Date("2026-11-22T12:05:00.000Z"));
  await UserProfilesHelper.update(Cookie, UserProfilesHelper.createBaseData());
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
    themePalette: "forest",
    weekStartsOn: "monday",
    dateFormat: "MM/dd/yyyy",
  });
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  const input = page.getByRole("textbox", {
    name: "Date of birth",
    exact: true,
  });
  await subsectionGap(
    page.getByRole("region", {
      name: "About me",
      exact: true,
    }),
    page.getByRole("group", {
      name: "Email addresses",
      exact: true,
    }),
  );
  await expect(input).toHaveAttribute("placeholder", "month/day/year");
  await input.fill("");
  await input.pressSequentially("13");
  await expect(
    page.getByText("Invalid month", {
      exact: true,
    }),
  ).toBeVisible();
  await input.fill("02/30");
  await expect(
    page.getByText("Invalid day", {
      exact: true,
    }),
  ).toBeVisible();
  await input.fill("02/29/0000");
  await expect(
    page.getByText("Invalid year", {
      exact: true,
    }),
  ).toBeVisible();
  await input.fill("02/2");
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await page
    .getByRole("button", {
      name: "Save",
      exact: true,
    })
    .click();
  await expect(input).toHaveValue("02/2");
  expect((await UserProfilesHelper.get(Cookie)).birthDate).toBe("2000-02-29");
  await input.fill("");
  await input.pressSequentially("02292000");
  await expect(input).toHaveValue("02/29/2000");
  await input.pressSequentially("9x");
  await expect(input).toHaveValue("02/29/2000");
  await page
    .getByRole("button", {
      name: "Choose Date of birth",
      exact: true,
    })
    .click();
  const calendar = page.getByRole("dialog", {
    name: "Date of birth",
    exact: true,
  });
  const selected = calendar.locator('[data-calendar-date="2000-02-29"]');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  const selectors = calendar.getByRole("combobox");
  const boxes = await selectors.evaluateAll((elements) =>
    elements.map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return {
        x,
        y,
        width,
        height,
      };
    }),
  );
  expect(boxes).toHaveLength(3);
  expect(new Set(boxes.map((box) => box.y)).size).toBe(1);
  const month = calendar.getByRole("combobox", {
    name: "Month",
    exact: true,
  });
  await month.click();
  await expect(
    calendar.getByRole("option", {
      name: "December",
      exact: true,
    }),
  ).toBeVisible();
  const panel = await calendar.boundingBox();
  const list = await calendar.getByRole("listbox").boundingBox();
  if (!(panel && list)) {
    throw new Error("Calendar and month list must be visible");
  }
  expect(
    list.y < panel.y || list.y + list.height > panel.y + panel.height,
  ).toBe(true);
  expect(list.x).toBeGreaterThanOrEqual(0);
  expect(list.x + list.width).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 0,
  );
  await capture(page, "calendar-month-menu.png", {
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  await expect(month).toHaveAttribute("aria-expanded", "false");
  await expect(calendar).toBeVisible();
  await selected.focus();
  await selected.press("Home");
  await expect(
    calendar.locator('[data-calendar-date="2000-02-28"]'),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
  await expect(input).toBeFocused();
  await page
    .getByRole("button", {
      name: "Choose Date of birth",
      exact: true,
    })
    .click();
  await calendar
    .getByRole("combobox", {
      name: "Year",
      exact: true,
    })
    .click();
  await calendar
    .getByRole("option", {
      name: "2023",
      exact: true,
    })
    .click();
  await calendar
    .getByRole("combobox", {
      name: "Day",
      exact: true,
    })
    .click();
  await expect(
    calendar.getByRole("option", {
      name: "29",
      exact: true,
    }),
  ).toHaveCount(0);
  await calendar
    .getByRole("option", {
      name: "28",
      exact: true,
    })
    .click();
  await expect(calendar).toBeHidden();
  await expect(input).toHaveValue("02/28/2023");
  await expect(input).not.toBeFocused();
  await expect(
    page.getByRole("button", {
      name: "Choose Date of birth",
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole("button", {
      name: "Choose Date of birth",
      exact: true,
    })
    .click();
  await page.keyboard.press("Tab");
  await expect(calendar).toBeHidden();
  await expect(
    page.getByRole("combobox", {
      name: "Sex",
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole("button", {
      name: "Save",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Edit",
      exact: true,
    }),
  ).toBeVisible();
  expect((await UserProfilesHelper.get(Cookie)).birthDate).toBe("2023-02-28");
});
