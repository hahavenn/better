import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("restores a tab on reload and repairs invalid links without losing URL context", {
  tag: "@spaces",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const older = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Older workspace",
    createdAt: "2026-04-25T12:00:00.000Z",
    updatedAt: "2026-04-25T12:00:00.000Z",
  });
  const newer = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Current workspace",
    createdAt: "2026-04-26T12:00:00.000Z",
    updatedAt: "2026-04-26T12:00:00.000Z",
  });
  await page.goto("/en?from=test&space=missing#__better");
  const selected = (id: string) =>
    expect(page).toHaveURL(
      (url) =>
        url.pathname === "/en" &&
        url.searchParams.get("from") === "test" &&
        url.searchParams.getAll("space").length === 1 &&
        url.searchParams.get("space") === id &&
        url.hash === "#__better",
    );
  await selected(newer);
  const historyLength = await page.evaluate(() => history.length);
  const mobile = page.getByRole("combobox", {
    name: "Spaces",
  });
  if (await mobile.isVisible()) {
    await mobile.click();
    await page
      .getByRole("option", {
        name: "Older workspace",
      })
      .click();
  } else {
    await page
      .getByRole("tab", {
        name: "Older workspace",
      })
      .click();
  }
  await selected(older);
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Older workspace",
      level: 1,
    }),
  ).toBeVisible();
  await selected(older);
  await page.goto(`/en?from=test&space=${older}&space=${newer}#__better`);
  await selected(newer);
});
