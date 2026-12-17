import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import subsectionGap from "~~/tests/playwright/helpers/subsectionGap.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("matches the populated profile view layout", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  const profile = UserProfilesHelper.createBaseData();
  await UserProfilesHelper.update(Cookie, profile);
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await expect(
    page.getByText("Alex Example", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(async () => {
    const heading = await page
      .getByRole("heading", {
        level: 2,
      })
      .boundingBox();
    const form = await page.locator("form").boundingBox();
    const edit = await page
      .getByRole("button", {
        name: "Edit",
        exact: true,
      })
      .boundingBox();
    if (!(heading && form && edit)) {
      throw new Error("Profile heading and Edit button must be visible");
    }
    expect(edit.x + edit.width).toBeCloseTo(form.x + form.width, 0);
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      expect(edit.y).toBeCloseTo(heading.y, 0);
      expect(heading.x + heading.width).toBeLessThan(edit.x);
    } else {
      expect(edit.x).toBeCloseTo(form.x, 0);
    }
  }).toPass();
  const links = page.getByRole("group", {
    name: "Links",
    exact: true,
  });
  await expect(links.locator('[aria-hidden="true"] svg')).toHaveCount(
    profile.links.length,
  );
  await capture(page, "profile-view.png");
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
});
