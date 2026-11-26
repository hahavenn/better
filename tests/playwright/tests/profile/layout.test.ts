import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps responsive profile geometry, text emphasis and navigation alignment stable", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  await UserProfilesHelper.update(Cookie, UserProfilesHelper.createBaseData());
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("does not conform")) {
      warnings.push(message.text());
    }
  });
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  const avatar = page.getByRole("img", {
    name: "Profile photo placeholder",
  });
  const avatarBox = await avatar.boundingBox();
  if (!avatarBox) {
    throw new Error("Avatar not visible");
  }
  const mobile = (page.viewportSize()?.width ?? 0) < 768;
  if (mobile) {
    const formBox = await page.locator("form").boundingBox();
    expect(avatarBox.width).toBeCloseTo(formBox?.width ?? 0, 0);
  } else {
    expect(avatarBox.width).toBe(256);
  }
  expect(avatarBox.height).toBeCloseTo(avatarBox.width, 0);
  await expect(
    page.getByText("Full name:", {
      exact: true,
    }),
  ).toHaveCSS("font-weight", "700");
  const personal = page.getByText("Personal:", {
    exact: true,
  });
  await expect(personal).toHaveCSS("font-weight", "700");
  await expect(
    page.getByRole("link", {
      name: "person@example.test",
      exact: true,
    }),
  ).toHaveCSS("text-decoration-line", "underline");
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await expect(
      page.getByRole("button", {
        name: "Log out",
        exact: true,
      }),
    ).toHaveCount(1);
  } else {
    await page
      .getByRole("button", {
        name: "Profile",
        exact: true,
      })
      .click();
  }
  const nav = page.getByRole("navigation", {
    name: "Profile navigation",
    exact: true,
  });
  const link = nav.getByRole("link", {
    name: "Profile",
    exact: true,
  });
  const labelOffset = await link.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && node.textContent?.trim() !== "Profile") {
      node = walker.nextNode();
    }
    if (!node) {
      throw new Error("Visible navigation label missing");
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    return (
      range.getBoundingClientRect().left - element.getBoundingClientRect().left
    );
  });
  expect(labelOffset).toBeLessThan(60);
  if ((page.viewportSize()?.width ?? 0) < 1280) {
    await page.keyboard.press("Escape");
  }
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  const date = page.getByLabel("Date of birth", {
    exact: true,
  });
  await expect(date).toHaveValue("2000-02-29");
  const save = page.getByRole("button", {
    name: "Save",
    exact: true,
  });
  await expect(save).toHaveCSS("justify-content", "center");
  const emails = page.getByRole("group", {
    name: "Email addresses",
    exact: true,
  });
  const fields = emails.getByRole("textbox");
  await expect(fields).toHaveCount(2);
  await expect(fields.nth(0)).toBeVisible();
  await expect(fields.nth(1)).toBeVisible();
  // Measure both fields in one browser turn so scrolling cannot split frames.
  await expect
    .poll(() =>
      fields.evaluateAll((elements) => {
        const [name, value] = elements;
        if (!(name && value)) {
          return null;
        }
        return (
          name.getBoundingClientRect().top - value.getBoundingClientRect().top
        );
      }),
    )
    .toBe(0);
  await page
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("February 29, 2000", {
      exact: true,
    }),
  ).toBeVisible();
  expect(warnings).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
