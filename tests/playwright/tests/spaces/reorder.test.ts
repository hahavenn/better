import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "keeps space and note order after reload",
  {
    tag: [
      "@space/notes",
      "@spaces",
    ],
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          createdAt: "2026-04-26T15:49:30.472Z",
          description: "First space description",
          name: "First space",
          updatedAt: "2026-04-26T15:49:30.472Z",
        }),
        SpacesHelper.notes.createBaseData(user.id, {
          createdAt: "2026-04-26T15:49:30.473Z",
          description: "Second space description",
          name: "Second space",
          updatedAt: "2026-04-26T15:49:30.473Z",
        }),
        SpacesHelper.notes.createBaseData(user.id, {
          createdAt: "2026-04-26T15:49:30.474Z",
          description: "Third space description",
          name: "Third space",
          updatedAt: "2026-04-26T15:49:30.474Z",
        }),
      ],
      Cookie,
    );
    const [firstSpace, , thirdSpace] = data.success;
    if (!(firstSpace && thirdSpace)) {
      throw new Error("Spaces not created");
    }

    const firstNoteId = await NotesHelper.createOne(firstSpace.id, Cookie, {
      name: "First note",
    });
    const secondNoteId = await NotesHelper.createOne(firstSpace.id, Cookie, {
      afterId: firstNoteId,
      name: "Second note",
    });
    await NotesHelper.createOne(firstSpace.id, Cookie, {
      afterId: secondNoteId,
      name: "Third note",
    });

    await page.goto("/en");
    const isMobile = testInfo.project.name.startsWith("mobile");
    if (isMobile) {
      const spaceSelect = page.getByRole("combobox", {
        name: "Spaces",
      });
      await spaceSelect.click();
      await expect(page.getByRole("option")).toHaveText([
        "First space",
        "Second space",
        "Third space",
      ]);
      await page
        .getByRole("option", {
          name: "First space",
        })
        .click();
    } else {
      const thirdSpaceTab = page.getByRole("tab", {
        name: "Third space",
      });
      await thirdSpaceTab.click();
      await thirdSpaceTab.press("Alt+ArrowLeft");
      await page.reload();
      await expect(page.getByRole("tab")).toHaveText([
        "First space",
        "Third space",
        "Second space",
      ]);
      await page
        .getByRole("tab", {
          name: "First space",
        })
        .click();
    }

    await expect(
      page.getByRole("heading", {
        name: "First note",
      }),
    ).toBeVisible();

    if (testInfo.project.name.startsWith("desktop")) {
      await page
        .getByRole("button", {
          name: "Space actions",
        })
        .click();
      await page
        .getByRole("checkbox", {
          name: "Drag mode",
        })
        .click();
      await page
        .getByRole("heading", {
          name: "Third note",
        })
        .locator("xpath=ancestor::li[1]")
        .getByRole("button", {
          name: "Drag note",
        })
        .press("Alt+ArrowLeft");
      await page.reload();
      await expect(
        page.getByRole("heading", {
          level: 3,
        }),
      ).toHaveText([
        "First note",
        "Third note",
        "Second note",
      ]);
    } else {
      await page.reload();
      await expect(
        page.getByRole("heading", {
          level: 3,
        }),
      ).toHaveText([
        "First note",
        "Second note",
        "Third note",
      ]);
    }

    await capture(page, "ordered-space.png");

    if (isMobile) {
      await page
        .getByRole("combobox", {
          name: "Spaces",
        })
        .click();
      await expect(
        page.getByRole("option", {
          name: "Third space",
        }),
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("tab", {
          name: "Third space",
        }),
      ).toBeVisible();
    }
    expect(thirdSpace.id).not.toBe(firstSpace.id);
  },
);
