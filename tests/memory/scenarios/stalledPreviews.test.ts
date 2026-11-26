import { readFile } from "node:fs/promises";
import { expect, type Route } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import objectUrlCount from "../helpers/objectUrlCount.js";

import { test } from "../fixtures.js";

test("releases stalled thumbnail consumers when their page is left", {
  tag: [
    "@files",
    "@space/notes",
    "@profile",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { page, Cookie, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Stalled preview",
  });
  const { file } = await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    await readFile("tests/fixtures/files/sampleImage.png"),
    {
      name: "stalled.png",
      mime: "image/png",
    },
  );
  const endpoint = `/api/files/${file.id}`;
  let held: Route | null = null;
  const intercept = (route: Route) => {
    held = route;
  };
  await page.route(`**${endpoint}`, intercept);
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  try {
    await checkMemory(async () => {
      held = null;
      await page
        .getByRole("link", {
          name: "Go to main page",
          exact: true,
        })
        .click();
      await expect(
        page.getByRole("button", {
          name: "Open stalled.png",
          exact: true,
        }),
      ).toBeVisible();
      await expect.poll(() => held !== null).toBe(true);
      const failed = page.waitForEvent("requestfailed", {
        predicate: (request) => new URL(request.url()).pathname === endpoint,
        timeout: 5000,
      });
      await page
        .getByRole("link", {
          name: "Go to profile page",
          exact: true,
        })
        .click();
      await expect(
        page.getByRole("button", {
          name: "Log out",
          exact: true,
        }),
      ).toBeVisible();
      await failed;
      // Dispose the intercepted route only after observing application cancellation.
      const route = held as Route | null;
      await route?.abort().catch(() => undefined);
      held = null;
      expect(await objectUrlCount(page)).toBe(0);
    });
  } finally {
    const route = held as Route | null;
    await route?.abort().catch(() => undefined);
    await page.unroute(`**${endpoint}`, intercept);
  }
});
