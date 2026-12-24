import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import create from "~~/tests/helpers/spaces/passwords/__createOne.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("switches directly to the newest archived vault and back to the previous tab", {
  tag: [
    "@spaces",
    "@space/passwords",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
      "passwords",
    ],
  });
  const previous = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Current",
  });
  const older = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    older,
    {
      archivedAt: "2025-01-01T00:00:00.000Z",
    },
    Cookie,
  );
  const id = await create(Cookie, user.id);
  await page.goto(`/en?space=${id}`);
  await waitForNuxtHydration(page);
  const menu = page.getByRole("button", {
    name: "Space actions",
  });
  await menu.click();
  await page
    .getByRole("button", {
      name: "Archive space",
    })
    .click();
  const enter = page.getByRole("button", {
    name: "Space archive (2)",
  });
  await expect(enter).toHaveText("(2)");
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("space") === previous,
  );
  await enter.click();
  await expect(page).toHaveURL((url) => url.searchParams.get("space") === id);
  await page
    .getByRole("button", {
      name: "Exit archive",
    })
    .click();
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("space") === previous,
  );
  await enter.click();
  await menu.click();
  await page
    .getByRole("button", {
      name: "Restore space",
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Space archive (1)",
    }),
  ).toBeVisible();
  expect((await SpacesHelper.getById(Cookie, id)).space).toMatchObject({
    archivedAt: null,
    baseSettings: {
      deleteRequiresPassword: true,
    },
    values: {
      mode: "server",
    },
  });
});
