import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";

import FilesHelper from "~~/tests/helpers/files/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteFilesHelper from "~~/tests/helpers/spaces/values/notes/items/files/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import objectUrlCount from "../helpers/objectUrlCount.js";

import { test } from "../fixtures.js";

test("releases session previews and recovered upload state across repeated login and logout", {
  tag: [
    "@auth",
    "@files",
    "@space/notes",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { page, Cookie, user, password } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
    successToastsEnabled: false,
    infoToastsEnabled: false,
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Private memory space",
  });
  const noteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Private memory note",
  });
  await NoteFilesHelper.publish(
    Cookie,
    spaceId,
    noteId,
    await readFile("tests/fixtures/files/sampleImage.png"),
    {
      name: "sessionImage.png",
      mime: "image/png",
    },
  );
  // One recoverable record stays constant across every cycle; no growing fixtures.
  await NoteFilesHelper.reserve(Cookie, spaceId, noteId, [
    FilesHelper.createBaseData({
      name: "waitingSource.bin",
    }),
  ]);
  await page.goto("/en");
  await waitForNuxtHydration(page);
  async function signOut() {
    await expect(
      page
        .getByRole("button", {
          name: "Open sessionImage.png",
          exact: true,
        })
        .locator("img"),
    ).toBeVisible();
    await expect.poll(() => objectUrlCount(page)).toBe(1);
    await expect(
      page.getByRole("complementary", {
        name: "Uploads",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", {
        name: "Go to profile page",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: "Log out",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("link", {
        name: "Go to authentication page",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Private memory note",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("complementary", {
        name: "Uploads",
        exact: true,
      }),
    ).toHaveCount(0);
    expect(await objectUrlCount(page)).toBe(0);
  }
  await signOut();
  await checkMemory(async () => {
    await page
      .getByRole("link", {
        name: "Go to authentication page",
        exact: true,
      })
      .click();
    await page
      .getByLabel("Username", {
        exact: true,
      })
      .fill(user.username);
    await page
      .getByLabel("Password", {
        exact: true,
      })
      .fill(password);
    await page
      .getByRole("form", {
        name: "Log in",
        exact: true,
      })
      .getByRole("button", {
        name: "Log in",
        exact: true,
      })
      .click();
    await signOut();
  });
});
