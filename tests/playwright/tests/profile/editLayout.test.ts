import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import colors from "~~/tests/playwright/helpers/colors.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import subsectionGap from "~~/tests/playwright/helpers/subsectionGap.js";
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
  const cancel = page.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  const save = page.getByRole("button", {
    name: "Save",
    exact: true,
  });
  const expected = await colors(page, {
    neutralText: "--plt-neutral-surface-text-default",
    neutralHover: "--plt-neutral-bg-hover",
    thematicFill: "--plt-forest-bg-default",
  });
  await page.mouse.move(0, 0);
  await expect(cancel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(cancel).toHaveCSS("color", expected.neutralText);
  const links = page.getByRole("group", {
    name: "Links",
    exact: true,
  });
  await expect(links.locator('[aria-hidden="true"] svg')).toHaveCount(
    profile.links.length * 2 + 1,
  );
  await capture(page, "profile-edit.png");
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

  await UserSettingsHelper.update(Cookie, {
    themePalette: "forest",
  });
  await page.reload();
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await page.mouse.move(0, 0);
  await expect(cancel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(cancel).toHaveCSS("color", expected.neutralText);
  await expect(save).toHaveCSS("background-color", expected.thematicFill);
  await cancel.hover();
  await expect(cancel).toHaveCSS("background-color", expected.neutralHover);
  await cancel.click();
  await expect(
    page.getByRole("button", {
      name: "Edit",
      exact: true,
    }),
  ).toBeVisible();
});
