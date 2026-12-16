import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import {
  openSettingsDropdown,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";
import repeat from "../helpers/repeat.js";
import settle from "../helpers/settle.js";

import { test } from "../fixtures.js";

test("releases notes pages across repeated animated navigation", {
  tag: [
    "@space/notes",
    "@settings",
    "@profile",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Memory navigation",
  });
  await repeat(10, async (index) => {
    await NotesHelper.createOne(spaceId, Cookie, {
      name: `Memory note ${index}`,
    });
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await expect(
    page.getByRole("heading", {
      name: "Memory note 0",
      exact: true,
    }),
  ).toBeVisible();
  await checkMemory(async () => {
    const note = page
      .getByRole("heading", {
        name: "Memory note 0",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await openSettingsDropdown(
      note.getByRole("button", {
        name: "Note actions",
        exact: true,
      }),
    );
    await note
      .getByRole("button", {
        name: "Color",
        exact: true,
      })
      .click();
    await expect(
      note.getByRole("button", {
        name: "Theme color",
        exact: true,
      }),
    ).toBeVisible();
    // Leave the content-sized palette open so its observer must leave with the page.

    await page
      .getByRole("link", {
        name: "Go to settings",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Change username",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", {
        name: "Application",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Theme color",
        exact: true,
      }),
    ).toBeVisible();
    await openSettingsDropdown(
      page.getByRole("button", {
        name: "Choose theme color: Neutral",
        exact: true,
      }),
    );
    await expect(
      page.getByRole("dialog", {
        name: "Theme color",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", {
        name: "Notifications",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Pop-up notifications",
        exact: true,
      }),
    ).toBeVisible();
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
    await page
      .getByRole("button", {
        name: "Edit",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: "Choose Date of birth",
        exact: true,
      })
      .click();
    const calendar = page.getByRole("dialog", {
      name: "Date of birth",
      exact: true,
    });
    await calendar
      .getByRole("combobox", {
        name: "Month",
        exact: true,
      })
      .click();
    await expect(calendar.getByRole("listbox")).toBeVisible();
    // Navigate with the nested fixed list still open: its listeners and the
    // calendar's input/focus observers must leave with the profile scope.
    await page
      .getByRole("link", {
        name: "Go to main page",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Memory note 0",
        exact: true,
      }),
    ).toBeVisible();
  });

  // Keep this contract check after measurement so it cannot retain old nodes
  // or change the locale/data state of the memory checkpoints.
  const origin = await page.evaluate(() => performance.timeOrigin);
  await page.evaluate(async () => {
    const root = document.querySelector("#__better") as HTMLElement & {
      __vue_app__?: {
        config: {
          globalProperties: {
            $router?: {
              push: (path: string) => Promise<void>;
            };
          };
        };
      };
    };
    const router = root.__vue_app__?.config.globalProperties.$router;
    if (!router) {
      throw new Error("Nuxt router is unavailable");
    }
    await router.push("/en?source=memory#__better");
  });
  await page
    .getByRole("combobox", {
      name: "Select language",
      exact: true,
    })
    .click();
  await page
    .getByRole("option", {
      name: "Русский",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/ru" &&
      url.searchParams.get("source") === "memory" &&
      url.hash === "#__better",
  );
  await expect(
    page.getByRole("combobox", {
      name: "Выбрать язык",
      exact: true,
    }),
  ).toContainText("Русский");
  await expect(
    page.getByRole("heading", {
      name: "Memory note 0",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("combobox", {
      name: "Выбрать язык",
      exact: true,
    })
    .click();
  await page
    .getByRole("option", {
      name: "English",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/en" &&
      url.searchParams.get("source") === "memory" &&
      url.hash === "#__better",
  );
  await expect(
    page.getByRole("combobox", {
      name: "Select language",
      exact: true,
    }),
  ).toContainText("English");
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin);
  await page.emulateMedia({
    reducedMotion: "reduce",
  });
  const motion = await page.evaluateHandle(() => {
    const events: string[] = [];
    const onRun = (event: TransitionEvent) => {
      if (
        event.target instanceof Element &&
        event.target.matches(".page-enter-active, .page-leave-active")
      ) {
        events.push(event.propertyName);
      }
    };
    document.addEventListener("transitionrun", onRun);
    return {
      events,
      dispose: () => document.removeEventListener("transitionrun", onRun),
    };
  });
  try {
    await page
      .getByRole("link", {
        name: "Go to settings",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Change username",
        exact: true,
      }),
    ).toBeVisible();
    await settle(page);
    expect(await motion.evaluate((state) => state.events)).toEqual([]);
  } finally {
    await motion.evaluate((state) => state.dispose());
    await motion.dispose();
  }
});
