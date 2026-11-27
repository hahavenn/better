import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps one contextual mode above fullscreen controls and gives Escape to one interaction", {
  tag: [
    "@space/notes",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
  });
  // Keep random active-outline variants stable across visual checkpoints.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  const { data } = await SpacesHelper.create(
    [
      SpacesHelper.notes.createBaseData(user.id, {
        description: "Context bar layout",
        name: "A long workspace name for checking fullscreen controls and contextual modes",
      }),
    ],
    Cookie,
  );
  const space = data.success[0];
  if (!space) {
    throw new Error("Space not created");
  }
  const first = await NotesHelper.createOne(space.id, Cookie, {
    name: "First note",
  });
  await NotesHelper.createOne(space.id, Cookie, {
    name: "Second note",
    afterId: first,
  });
  await page.goto("/en");
  const menu = page.locator('[data-action-log="space.menu.toggle"]');
  const bar = page.locator("[data-context-bar]");
  const exit = page.locator('[data-action-log="space.fullscreen.exit"]');

  await menu.click();
  await page.locator('[data-action-log="note.selection.selectAll"]').click();
  await expect(bar).toContainText("Selected — 2");
  await page.keyboard.press("f");
  await expect(exit).toBeVisible();
  await expect(exit).toHaveAccessibleName("Exit fullscreen");
  await expect(exit).toHaveCSS("border-top-style", "solid");
  await expect(exit).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await expect
    .poll(async () => {
      const panel = await bar.boundingBox();
      const controls = await menu.boundingBox();
      return panel && controls ? controls.y > panel.y + panel.height : false;
    })
    .toBe(true);
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(bar).toBeVisible();
  await expect(exit).toBeVisible();

  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await menu.click();
    await page.locator('[data-action-log="note.dragMode.toggle"]').click();
    await expect(bar).toHaveCount(1);
    await expect(bar).toContainText("Drag mode");
    await expect(
      page.getByRole("checkbox", {
        name: "Select note First note",
      }),
    ).toHaveCount(0);
    const handle = page
      .getByRole("heading", {
        name: "First note",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]")
      .getByRole("button", {
        name: "Drag note",
        exact: true,
      });
    await expect
      .poll(async () => {
        const panel = await bar.boundingBox();
        const dragHandle = await handle.boundingBox();
        return panel && dragHandle
          ? dragHandle.y > panel.y + panel.height
          : false;
      })
      .toBe(true);
    await handle.press("Alt+ArrowRight");
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "Second note",
      "First note",
    ]);
    await page.locator('[data-action-log="note.dragMode.close"]').waitFor({
      state: "visible",
    });
    await expect(
      page.locator('[data-action-log="note.dragMode.close"]'),
    ).toBeEnabled();
    await handle.dragTo(
      page
        .getByRole("heading", {
          name: "Second note",
          exact: true,
        })
        .locator("xpath=ancestor::li[1]"),
      {
        targetPosition: {
          x: 20,
          y: 30,
        },
      },
    );
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText([
      "First note",
      "Second note",
    ]);
    await expect(bar).toBeVisible();
  }

  await exit.click();
  await expect(exit).toHaveCount(0);
  await expect(menu).toBeFocused();
  await expect(bar).toBeVisible();
  await expect
    .poll(async () => {
      const bounds = await bar.boundingBox();
      return bounds ? bounds.y > 40 : false;
    })
    .toBe(true);
  await page.keyboard.press("f");
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(exit).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(exit).toHaveCount(0);

  await page.goto("/ru");
  await expect(
    page.getByRole("heading", {
      level: 3,
    }),
  ).toHaveText([
    "First note",
    "Second note",
  ]);
  await menu.click();
  await page.locator('[data-action-log="note.selection.selectAll"]').click();
  await page.keyboard.press("f");
  await expect(exit).toHaveAccessibleName("Выйти из полноэкранного режима");
  await expect(bar).toHaveCount(1);
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await menu.click();
    await page.locator('[data-action-log="note.dragMode.toggle"]').click();
    await expect(bar).toContainText("Режим перетаскивания");
  }
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= globalThis.innerWidth,
      ),
    )
    .toBe(true);
  await capture(page, "fullscreen-context.png", {
    fullPage: false,
  });
});
