import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("matches the populated profile editor layout", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  const profile = UserProfilesHelper.createBaseData();
  await UserProfilesHelper.update(Cookie, profile);
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("textbox", {
      name: "About me",
      exact: true,
    }),
  ).toHaveValue(profile.about ?? "");
  await page
    .getByRole("textbox", {
      name: "Full name",
      exact: true,
    })
    .focus();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(async () => {
    const heading = await page
      .getByRole("heading", {
        level: 2,
      })
      .boundingBox();
    const form = await page.locator("form").boundingBox();
    const cancel = await page
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .boundingBox();
    const save = await page
      .getByRole("button", {
        name: "Save",
        exact: true,
      })
      .boundingBox();
    if (!(heading && form && cancel && save)) {
      throw new Error("Profile heading and action buttons must be visible");
    }
    expect(save.x + save.width).toBeCloseTo(form.x + form.width, 0);
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      expect(cancel.y).toBeCloseTo(heading.y, 0);
      expect(save.y).toBeCloseTo(cancel.y, 0);
      expect(heading.x + heading.width).toBeLessThan(cancel.x);
    } else {
      expect(cancel.x).toBeCloseTo(form.x, 0);
      expect(cancel.width).toBeCloseTo(save.width, 0);
    }
  }).toPass();
  await capture(page, "profile-edit.png");
});
