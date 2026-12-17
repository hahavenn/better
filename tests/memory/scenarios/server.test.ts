import { expect } from "@playwright/test";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import repeat from "../helpers/repeat.js";
import serverSample from "../helpers/serverSample.js";

import { test } from "../fixtures.js";

test("bounds retained server memory across SSR and authenticated API batches", {
  tag: [
    "@admin",
    "@spaces",
    "@settings",
    "@profile",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { page, Cookie, user } = authenticated;
  const devAssignment = await ApiHelper.fetch("/api/dev/users/admin", {
    method: "POST",
    body: JSON.stringify({
      userId: user.id,
    }),
  });
  await devAssignment.text();
  expect(devAssignment.status).toBe(404);
  await SpacesHelper.notes.createOne(Cookie, user.id);
  await page.goto("/en");
  await checkMemory(async () => {
    await repeat(5, async () => {
      await Promise.all(
        [
          "/en",
          "/en/settings/account",
          "/en/profile",
          "/api/spaces",
          "/api/users/me/settings",
        ].map(async (path) => {
          const response = await ApiHelper.fetch(path, {
            headers: {
              Cookie,
            },
          });
          await response.text();
          expect(response.status, path).toBe(200);
        }),
      );
    });
  }, serverSample);
});
