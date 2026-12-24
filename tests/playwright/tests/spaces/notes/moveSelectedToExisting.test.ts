import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "moves selected notes to an existing space",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const { data } = await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Selected move source",
        }),
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Selected move target",
        }),
      ],
      Cookie,
    );
    const [sourceSpace, targetSpace] = data.success;
    if (!(sourceSpace && targetSpace)) {
      throw new Error("Spaces not created");
    }

    const firstId = await NotesHelper.createOne(sourceSpace.id, Cookie, {
      name: "First selected move",
    });
    await NotesHelper.createOne(sourceSpace.id, Cookie, {
      afterId: firstId,
      name: "Second selected move",
    });
    await NotesHelper.createOne(targetSpace.id, Cookie, {
      name: "Existing target note",
    });

    await page.goto("/en");
    const selectSpace = async (name: string) => {
      if (testInfo.project.name.startsWith("mobile")) {
        await page
          .getByRole("combobox", {
            name: "Spaces",
          })
          .click();
        await page
          .getByRole("option", {
            name,
          })
          .click();
      } else {
        await page
          .getByRole("tab", {
            name,
          })
          .click();
      }
    };

    await selectSpace("Selected move source");
    await page
      .getByRole("button", {
        name: "Space actions",
      })
      .click();
    await page
      .getByRole("button", {
        exact: true,
        name: "Select all",
      })
      .click();
    await page
      .getByRole("button", {
        name: "Selected — 2",
      })
      .click();
    await page
      .getByRole("button", {
        exact: true,
        name: "Move to…",
      })
      .click();
    const panel = page.getByRole("dialog");
    const destination = panel.getByRole("combobox", {
      name: "Move to:",
    });
    await expect(
      panel.getByRole("button", {
        name: "Create space",
        exact: true,
      }),
    ).toBeVisible();
    await destination.click();
    await expect(panel.getByRole("option")).toHaveText([
      "Selected move target",
    ]);
    await page
      .getByRole("option", {
        name: "Selected move target",
      })
      .click();
    const confirm = panel.getByRole("button", {
      name: "Confirm",
      exact: true,
    });
    await confirm.click();
    await expect(page.getByText("Notes moved")).toBeVisible();

    await selectSpace("Selected move target");
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "First selected move",
      "Second selected move",
      "Existing target note",
    ]);

    await selectSpace("Selected move source");
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveCount(0);
  },
);
