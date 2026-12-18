import { expect } from "@playwright/test";

import type { SpacesDuplicateResponse } from "~~/shared/apiResponses/spaces/duplicate.js";

import { SPACE_PANEL_ID, spaceTabId } from "~~/app/constants/spaces/domIds.js";
import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("duplicates the active space and preserves the original", {
  tag: "@spaces",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const sourceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Source space",
    description: "Preserved description",
    baseSettings: {
      deleteRequiresPassword: true,
      pinned: true,
    },
  });
  const original = (await SpacesHelper.getById(Cookie, sourceId)).space;
  await page.goto("/en");
  await waitForNuxtHydration(page);
  const panel = page.locator(`#${SPACE_PANEL_ID}`);
  await expect(panel).toHaveAttribute("aria-labelledby", spaceTabId(sourceId));
  await page.locator('[data-action-log="space.menu.toggle"]').click();

  const responsePromise = page.waitForResponse(
    (candidate) =>
      new URL(candidate.url()).pathname ===
        SPACES_ENDPOINTS.DUPLICATE(sourceId) &&
      candidate.request().method() === "POST",
  );
  await page
    .getByRole("button", {
      name: "Duplicate",
      exact: true,
    })
    .click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  const copy: SpacesDuplicateResponse = await response.json();
  expect(copy.id).not.toBe(sourceId);
  await expect(panel).toHaveAttribute("aria-labelledby", spaceTabId(copy.id));
  await expect(
    page.getByRole("heading", {
      name: "Source space",
      exact: true,
    }),
  ).toBeVisible();

  const persistedCopy = (await SpacesHelper.getById(Cookie, copy.id)).space;
  expect(persistedCopy.name).toBe(original.name);
  expect(persistedCopy.description).toBe(original.description);
  expect(persistedCopy.baseSettings).toEqual({
    deleteRequiresPassword: true,
    pinned: false,
  });
  expect((await SpacesHelper.getById(Cookie, sourceId)).space).toEqual(
    original,
  );
  expect(
    (await SpacesHelper.get(Cookie)).spaces
      .map((space) => space.id)
      .sort((first, second) => first.localeCompare(second)),
  ).toEqual(
    [
      sourceId,
      copy.id,
    ].sort((first, second) => first.localeCompare(second)),
  );
});
