import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("remembers declining the creation tutorial and allows a Russian manual restart", {
  tag: [
    "@spaces",
    "@settings",
  ],
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  await page.goto("/ru");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  const offer = page.getByRole("region", {
    name: "Предложение обучения созданию пространства",
  });
  await expect(offer).toBeVisible();
  await offer
    .getByRole("button", {
      name: "Не сейчас",
    })
    .click();
  await expect(offer).toHaveCount(0);
  expect(
    await (await page.request.get("/api/users/me/settings")).json(),
  ).toMatchObject({
    acknowledgedSpaceCreationTutorial: true,
  });
  await page.reload();
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  await expect(offer).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Как создать пространство?",
    })
    .click();
  const tutorial = page.getByRole("dialog", {
    name: "Что такое пространство?",
  });
  await expect(tutorial).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tutorial).toHaveCount(0);
  const reset = await page.request.post("/api/dev/users/me/tutorials/reset", {
    headers: {
      Cookie,
    },
  });
  expect(reset.status()).toBe(200);
  expect(await reset.json()).toMatchObject({
    acknowledgedSpaceCreationTutorial: false,
    acknowledgedSpaceTutorials: [],
  });
  await page.reload();
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  await expect(offer).toBeVisible();
});
