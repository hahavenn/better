import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps notifications above collapsed and expanded uploads with a visible gap", {
  tag: [
    "@space/notes",
    "@files",
  ],
}, async ({ authenticated }) => {
  const { Cookie, user, page } = authenticated;
  await page.addInitScript(() => {
    Math.random = () => 0.25;
  });
  const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id, {
    name: "Toast positioning",
    description: null,
  });
  await NotesHelper.createOne(spaceId, Cookie, {
    name: "Attachment note",
  });
  await page.goto("/en");
  const note = page
    .getByRole("heading", {
      name: "Attachment note",
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  await note
    .getByRole("button", {
      name: "Add note item",
      exact: true,
    })
    .click();
  await note.locator('input[type="file"]').setInputFiles({
    name: "plan.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("Original"),
  });
  const panel = page.getByRole("complementary", {
    name: "Uploads",
    exact: true,
  });
  await expect(panel).toHaveCSS("border-width", "1px");
  await expect(
    panel.getByText("Uploads · 0", {
      exact: true,
    }),
  ).toBeVisible();
  await panel
    .getByRole("button", {
      name: "Collapse uploads",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Space actions",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Duplicate",
      exact: true,
    })
    .click();
  const toast = page.getByRole("status").filter({
    hasText: "Space duplicated",
  });
  await expect(toast).toBeVisible();
  await expect
    .poll(async () => {
      const [p, t] = await Promise.all([
        panel.boundingBox(),
        toast.boundingBox(),
      ]);
      return p && t ? Math.round(p.y - t.y - t.height) : null;
    })
    .toBe(10);
  await page.mouse.move(0, 0);
  await capture(page, "collapsed-uploads-toast.png");
  await panel
    .getByRole("button", {
      name: "Uploads · 0",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => {
      const [p, t] = await Promise.all([
        panel.boundingBox(),
        toast.boundingBox(),
      ]);
      return p && t ? Math.round(p.y - t.y - t.height) : null;
    })
    .toBe(10);
  await page.mouse.move(0, 0);
  await capture(page, "expanded-uploads-toast.png");
  await toast.hover();
  const remove = page.locator(
    '[data-action-log="space.delete.request"]:visible',
  );
  if ((await remove.count()) === 0) {
    await page
      .getByRole("button", {
        name: "Space actions",
        exact: true,
      })
      .click();
  }
  await remove.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.body)
        .getPropertyValue("--uploads-panel-height")
        .trim(),
    ),
  ).toBe("0px");
  const toastHost = toast.locator("xpath=ancestor::ul[1]");
  await expect
    .poll(async () => {
      const box = await toastHost.boundingBox();
      const viewport = page.viewportSize();
      return box && viewport
        ? Math.round(viewport.height - box.y - box.height)
        : null;
    })
    .toBe(10);
  const viewport = page.viewportSize();
  if (viewport && viewport.width < 768) {
    const primary = dialog.getByRole("button", {
      name: "Delete",
      exact: true,
    });
    const secondary = dialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    });
    const main = await primary.boundingBox();
    const cancel = await secondary.boundingBox();
    if (!(main && cancel)) {
      throw new Error("Missing footer geometry");
    }
    expect(main.y).toBeLessThan(cancel.y);
    expect(main.width).toBeCloseTo(cancel.width, 0);
    await page.setViewportSize({
      width: 568,
      height: 320,
    });
    await expect
      .poll(async () => {
        const a = await primary.boundingBox();
        const b = await secondary.boundingBox();
        return a && b ? Math.abs(a.y - b.y) : null;
      })
      .toBe(0);
    await page.setViewportSize(viewport);
  }
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();
  await expect(dialog).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.body)
        .getPropertyValue("--uploads-panel-height")
        .trim(),
    ),
  ).not.toBe("0px");
});
