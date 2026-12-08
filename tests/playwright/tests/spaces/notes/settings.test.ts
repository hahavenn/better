import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "persists notes settings and keeps drag mode session-only",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          description: "Settings space description",
          name: "Settings space",
        }),
      ],
      Cookie,
    );
    const space = data.success[0];
    if (!space) {
      throw new Error("Space not created");
    }
    const noteId = await NotesHelper.createOne(space.id, Cookie, {
      canBeComplete: true,
      name: "Settings note",
    });
    await NoteItemsHelper.createOne(space.id, noteId, Cookie, {
      complete: false,
      type: "text",
      value: "Settings item",
    });
    await page.goto("/en");

    const openSpaceMenu = async () => {
      const trigger = page.getByRole("button", {
        name: "Space actions",
      });
      if ((await trigger.getAttribute("aria-expanded")) !== "true") {
        await trigger.click();
      }
    };

    await openSpaceMenu();
    // Child creation updates the space timestamp to the current server
    // time; keep the visual baseline deterministic without changing behavior.
    await page.locator(".space_timestamps span").evaluateAll((elements) => {
      for (const element of elements) {
        element.textContent = "04/26/2026 at 06:49 PM (5 months ago)";
      }
    });
    await page.mouse.move(0, 0);
    await capture(page, "settings-dropdown.png");

    await page
      .getByRole("checkbox", {
        name: "Progress bar",
      })
      .click();
    await expect(page.getByRole("progressbar")).toBeVisible();

    await openSpaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Delete individual and selected notes without confirmation",
      })
      .click();
    await openSpaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Delete note items without confirmation",
      })
      .click();

    await openSpaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Collapse notes on open",
      })
      .click();

    if (testInfo.project.name.startsWith("desktop")) {
      await openSpaceMenu();
      await page
        .getByRole("checkbox", {
          name: "Drag mode",
        })
        .click();
      await expect(
        page.getByRole("button", {
          name: "Drag note",
        }),
      ).toBeVisible();
    } else {
      await openSpaceMenu();
      await expect(
        page.getByRole("checkbox", {
          name: "Drag mode",
        }),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
    }

    await page.reload();
    await expect(page.getByRole("progressbar")).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Drag note",
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Expand note items",
      }),
    ).toBeVisible();
    await capture(page, "space-with-persisted-settings.png");

    await openSpaceMenu();
    await page
      .getByRole("checkbox", {
        name: "Progress bar",
      })
      .click();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("progressbar")).toHaveCount(0);

    const noteHeading = page.getByRole("heading", {
      name: "Settings note",
    });
    await expect(noteHeading).toBeVisible();
    const note = noteHeading.locator("xpath=ancestor::li[1]");
    const expand = note.getByRole("button", {
      name: "Expand note items",
    });
    if (await expand.isVisible()) {
      await expand.click();
    }
    const item = note
      .getByText("Settings item", {
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await item.hover();
    await item
      .getByRole("button", {
        name: "Delete note item",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("alertdialog", {
        name: "Delete note item",
      }),
    ).toHaveCount(0);
    await expect(
      note.getByText("Settings item", {
        exact: true,
      }),
    ).toHaveCount(0);

    await note
      .getByRole("button", {
        name: "Note actions",
      })
      .click();
    await page
      .getByRole("button", {
        exact: true,
        name: "Delete note",
      })
      .click();
    await expect(
      page.getByRole("alertdialog", {
        name: "Delete note",
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: "Settings note",
      }),
    ).toHaveCount(0);
  },
);
