import { readFile } from "node:fs/promises";
import { expect, type Route } from "@playwright/test";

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
  const held: Route[] = [];
  let logoutRequest: Route | null = null;
  await page.route("**/*?logout-probe", (route) => {
    held.push(route);
  });
  await page.route("**/api/_auth/session", (route) => {
    if (route.request().method() === "DELETE") {
      logoutRequest = route;
      return;
    }
    return route.continue();
  });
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
    await page.evaluate(() => {
      // Exercise both ordinary API work and the auth library's session URL.
      $fetch("/api/spaces?logout-probe").catch(() => undefined);
      $fetch("/api/_auth/session?logout-probe").catch(() => undefined);
    });
    await expect.poll(() => held.length).toBe(2);
    const cancelled = Promise.all(
      held.map((route) =>
        page.waitForEvent("requestfailed", {
          predicate: (request) => request === route.request(),
          timeout: 5000,
        }),
      ),
    );
    await page
      .getByRole("button", {
        name: "Log out",
        exact: true,
      })
      .click();
    await expect.poll(() => logoutRequest !== null).toBe(true);
    await cancelled;
    expect(
      await page.evaluate(() =>
        fetch("/api/spaces?logout-probe").then(
          () => false,
          (error: unknown) =>
            error instanceof DOMException && error.name === "AbortError",
        ),
      ),
    ).toBe(true);
    expect(held).toHaveLength(2);
    await Promise.all(
      held.splice(0).map((route) => route.abort().catch(() => undefined)),
    );
    const logout = logoutRequest as Route | null;
    const completed = page.waitForResponse(
      (response) =>
        response.request().method() === "DELETE" &&
        new URL(response.url()).pathname === "/api/_auth/session",
    );
    await logout?.continue();
    expect((await completed).ok()).toBe(true);
    logoutRequest = null;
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
  try {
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
  } finally {
    await Promise.all(
      held.splice(0).map((route) => route.abort().catch(() => undefined)),
    );
    const logout = logoutRequest as Route | null;
    await logout?.abort().catch(() => undefined);
    await page.unroute("**/*?logout-probe");
    await page.unroute("**/api/_auth/session");
  }
});
