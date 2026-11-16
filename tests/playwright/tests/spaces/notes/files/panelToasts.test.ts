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
});
