import { expect } from "@playwright/test";

import { DESKTOP_BREAKPOINT } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps the responsive settings navigation sticky while scrolling", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  const isDesktop = (page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT;
  if (isDesktop) {
    await page.setViewportSize({
      width: 1440,
      height: 260,
    });
  }
  await page.goto("/en/settings/account");
  const navigation = isDesktop
    ? page.getByRole("navigation", {
        name: "Settings sections",
      })
    : page.getByRole("button", {
        name: "Settings: Account",
      });
  await expect(navigation).toBeVisible();
  const topBeforeScroll = await navigation.evaluate(
    (element) => element.getBoundingClientRect().top,
  );
  await page.addStyleTag({
    content:
      ".section_content::after { content: ''; display: block; height: 150vh; }",
  });
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect
    .poll(() =>
      navigation.evaluate((element) => element.getBoundingClientRect().top),
    )
    .toBeCloseTo(topBeforeScroll, 0);

  if (isDesktop) {
    const lastSection = navigation.getByRole("link", {
      exact: true,
      name: "Notifications",
    });
    await lastSection.scrollIntoViewIfNeeded();

    await expect(lastSection).toBeInViewport();
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Account",
      }),
    ).not.toBeInViewport();
    await expect(
      page.getByRole("heading", {
        exact: true,
        name: "Settings",
        level: 1,
      }),
    ).toBeInViewport();
  }
});
