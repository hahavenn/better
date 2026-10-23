import { expect } from "@playwright/test";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/spaces/values/notes/values/notesValues/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies a note value to another note in the current space", async ({
  authenticated,
}, testInfo) => {
  const { Cookie, page, user } = authenticated;
  const spaceName =
    "Value copy space with an intentionally long name that spans more than two lines in the dropdown";
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
  await SpacesHelper.patch(
    spaceId,
    {
      name: spaceName,
    },
    Cookie,
  );
  const sourceNoteId = await NotesHelper.createOne(spaceId, Cookie, {
    name: "Value copy source",
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Value copy target",
  });
  const sourceValueId = await NotesValuesHelper.createOne(
    spaceId,
    sourceNoteId,
    Cookie,
    {
      value: "Copied single value",
    },
  );

  await page.goto("/en");
  const source = page
    .getByRole("heading", {
      name: "Value copy source",
    })
    .locator("xpath=ancestor::li[1]");
  const sourceExpand = source.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await sourceExpand.click();
  }
  await source
    .getByRole("button", {
      name: "Note value actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Copy to…",
    })
    .click();

  const current = page.getByRole("button", {
    name: `Current: ${spaceName}`,
  });
  await expect(current).toBeVisible();
  await current.click();
  const notesHeading = page.getByText(`Notes in “${spaceName}”`, {
    exact: true,
  });
  const notesHeadingSize = await notesHeading.evaluate((element) => ({
    contentHeight: element.scrollHeight,
    visibleHeight: element.clientHeight,
  }));
  expect(notesHeadingSize.contentHeight).toBeGreaterThan(
    notesHeadingSize.visibleHeight,
  );
  await expect(
    page.getByRole("button", {
      name: "Value copy source",
    }),
  ).toHaveCount(0);
  const target = page.getByRole("button", {
    name: "Value copy target",
  });
  const panel = target.locator("xpath=ancestor::div[@aria-busy][1]");
  const panelSizeBeforeLoading = await panel.evaluate((element) => ({
    height: element.clientHeight,
    width: element.clientWidth,
  }));
  let releaseCopyRequest: (() => void) | undefined;
  const copyRequestStarted = new Promise<void>((resolveStarted) => {
    page.route(
      `**${NOTES_VALUES_ENDPOINTS.COPY(spaceId, sourceNoteId, sourceValueId)}`,
      async (route) => {
        resolveStarted();
        await new Promise<void>((resolveRequest) => {
          releaseCopyRequest = resolveRequest;
        });
        await route.continue();
      },
    );
  });

  await target.click();
  await copyRequestStarted;
  await expect(panel).toHaveAttribute("aria-busy", "true");
  const panelSizeWhileLoading = await panel.evaluate((element) => ({
    height: element.clientHeight,
    width: element.clientWidth,
  }));
  releaseCopyRequest?.();

  expect(panelSizeWhileLoading).toEqual(panelSizeBeforeLoading);

  await expect(page.getByText("Note value copied")).toBeVisible();
  await expect(
    source.getByText("Copied single value", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  const targetNote = page
    .getByRole("heading", {
      name: "Value copy target",
    })
    .locator("xpath=ancestor::li[1]");
  const targetExpand = targetNote.getByRole("button", {
    name: "Expand note values",
  });
  if (testInfo.project.name.startsWith("mobile")) {
    await targetExpand.click();
  }
  await expect(
    targetNote.getByText("Copied single value", {
      exact: true,
    }),
  ).toBeVisible();
});
