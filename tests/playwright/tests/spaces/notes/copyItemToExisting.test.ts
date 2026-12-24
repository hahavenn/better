import { expect } from "@playwright/test";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies a note item to another note in the current space", {
  tag: "@space/notes",
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  const spaceName =
    "Item copy space with an intentionally long name that spans more than two lines in the dropdown";
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    spaceId,
    {
      name: spaceName,
    },
    Cookie,
  );
  const sourceNoteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Item copy source",
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Item copy target",
  });
  const sourceItemId = await NoteItemsHelper.createOne(
    spaceId,
    sourceNoteId,
    Cookie,
    {
      value: "Copied single item",
    },
  );

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "Item copy source",
    })
    .locator("xpath=ancestor::li[1]");
  const sourceExpand = source.getByRole("button", {
    name: "Expand note items",
  });
  if (await sourceExpand.isVisible()) {
    await sourceExpand.click();
  }
  const itemActions = source.getByRole("button", {
    name: "Note item actions",
  });
  await itemActions.locator("xpath=ancestor::li[1]").hover();
  await itemActions.click();
  await page
    .getByRole("button", {
      name: "Copy to…",
    })
    .click();
  const panel = page.getByRole("dialog");
  const destination = panel.getByRole("combobox", {
    name: "Copy to:",
  });
  await expect(
    panel.getByRole("button", {
      name: "Create space",
      exact: true,
    }),
  ).toBeVisible();
  await expect(destination).toContainText("(current)");
  await panel
    .getByRole("combobox", {
      name: "Note",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("option", {
      name: "Item copy source",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("option", {
      name: "Item copy target",
      exact: true,
    })
    .click();
  const confirm = panel.getByRole("button", {
    name: "Confirm",
    exact: true,
  });
  const panelSizeBeforeLoading = await panel.evaluate((element) => ({
    height: element.clientHeight,
    width: element.clientWidth,
  }));
  let releaseCopyRequest: (() => void) | undefined;
  const copyRequestStarted = new Promise<void>((resolveStarted) => {
    page.route(
      `**${NOTE_ITEMS_ENDPOINTS.COPY(spaceId, sourceNoteId, sourceItemId)}`,
      async (route) => {
        resolveStarted();
        await new Promise<void>((resolveRequest) => {
          releaseCopyRequest = resolveRequest;
        });
        await route.continue();
      },
    );
  });

  await confirm.click();
  await copyRequestStarted;
  await expect(panel).toHaveAttribute("aria-busy", "true");
  const panelSizeWhileLoading = await panel.evaluate((element) => ({
    height: element.clientHeight,
    width: element.clientWidth,
  }));
  releaseCopyRequest?.();

  expect(panelSizeWhileLoading).toEqual(panelSizeBeforeLoading);

  await expect(page.getByText("Note item copied")).toBeVisible();
  await expect(
    source.getByText("Copied single item", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  const targetNote = page
    .getByRole("heading", {
      name: "Item copy target",
    })
    .locator("xpath=ancestor::li[1]");
  const targetExpand = targetNote.getByRole("button", {
    name: "Expand note items",
  });
  if (await targetExpand.isVisible()) {
    await targetExpand.click();
  }
  await expect(
    targetNote.getByText("Copied single item", {
      exact: true,
    }),
  ).toBeVisible();
});
