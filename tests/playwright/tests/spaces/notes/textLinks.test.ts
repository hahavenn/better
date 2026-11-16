import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const EXTERNAL_URL_REGEX = /^https:\/\/(?:www\.)?example\.(?:com|org)\//u;

test(
  "opens text links independently of editing and item selection",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.context().route(EXTERNAL_URL_REGEX, (route) =>
      route.fulfill({
        body: "<title>Linked document</title><p>Linked document</p>",
        contentType: "text/html",
      }),
    );
    const value = "Документация: https://example.com/docs и www.example.org/";
    const longAddress = `https://example.com/${"long-path-".repeat(12)}`;
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    const noteId = await NotesHelper.createOne(spaceId, Cookie, {
      canBeComplete: true,
      name: "Text links",
    });
    await NoteItemsHelper.create(spaceId, noteId, Cookie, [
      NoteItemsHelper.createBaseData(noteId, {
        value,
      }),
      NoteItemsHelper.createBaseData(noteId, {
        value: "https://example.com/only",
      }),
      NoteItemsHelper.createBaseData(noteId, {
        value: longAddress,
      }),
    ]);
    await page.goto("/en");
    const note = page
      .getByRole("heading", {
        name: "Text links",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    const firstLink = note.getByRole("link", {
      name: "https://example.com/docs",
      exact: true,
    });
    const secondLink = note.getByRole("link", {
      name: "www.example.org/",
      exact: true,
    });

    await expect(firstLink).toBeVisible();
    await expect(firstLink).toHaveAttribute("target", "_blank");
    const [clickedPage] = await Promise.all([
      page.waitForEvent("popup"),
      firstLink.click(),
    ]);
    await expect(clickedPage).toHaveURL("https://example.com/docs");
    await clickedPage.waitForLoadState();
    expect(await clickedPage.evaluate(() => window.opener)).toBeNull();
    await expect(note.getByRole("textbox")).toHaveCount(0);
    await clickedPage.close();

    await secondLink.focus();
    const [keyboardPage] = await Promise.all([
      page.waitForEvent("popup"),
      page.keyboard.press("Enter"),
    ]);
    await expect(keyboardPage).toHaveURL("https://www.example.org/");
    await keyboardPage.close();
    await expect(note.getByRole("textbox")).toHaveCount(0);

    const conjunction = note.getByRole("button", {
      name: "и",
      exact: true,
    });
    const firstRect = await firstLink.evaluate((element) => {
      const last = [
        ...element.getClientRects(),
      ].at(-1);
      if (!last) {
        throw new Error("Link has no visible text rectangle");
      }
      return {
        bottom: last.bottom,
        right: last.right,
      };
    });
    const conjunctionRect = await conjunction.boundingBox();
    if (!conjunctionRect) {
      throw new Error("Surrounding text is not visible");
    }
    expect(
      conjunctionRect.x > firstRect.right ||
        conjunctionRect.y >= firstRect.bottom,
    ).toBe(true);

    const completion = firstLink
      .locator("xpath=ancestor::li[1]")
      .getByRole("checkbox", {
        name: value,
        exact: true,
      });
    await completion.click();
    await expect(conjunction).toHaveCSS("text-decoration-line", "line-through");
    await completion.click();
    await expect(conjunction).toHaveCSS("text-decoration-line", "none");

    const longLink = note.getByRole("link", {
      name: longAddress,
      exact: true,
    });
    expect(
      await longLink.evaluate((element) =>
        [
          ...element.getClientRects(),
        ].every((rect) => rect.left >= 0 && rect.right <= innerWidth),
      ),
    ).toBe(true);
    await testInfo.attach("text-links", {
      body: await page.screenshot(),
      contentType: "image/png",
    });

    const text = note.getByRole("button", {
      name: "Документация:",
      exact: true,
    });
    await text.click();
    const editor = note.getByRole("textbox");
    await expect(editor).toHaveValue(value);
    await expect(editor).toBeFocused();
    await editor.press("Escape");
    await expect(firstLink).toBeVisible();
    await text.focus();
    await text.press("Space");
    await expect(editor).toHaveValue(value);
    const changedValue = `${value} изменено`;
    await editor.fill(changedValue);
    await editor.press("Enter");
    await expect(editor).toHaveCount(0);
    await expect(
      note.getByRole("button", {
        name: "изменено",
        exact: true,
      }),
    ).toBeVisible();

    const onlyLinkRow = note
      .getByRole("link", {
        name: "https://example.com/only",
        exact: true,
      })
      .locator("xpath=ancestor::li[1]");
    await onlyLinkRow.hover();
    await onlyLinkRow
      .getByRole("button", {
        name: "Note item actions",
        exact: true,
      })
      .click();
    await onlyLinkRow.locator('[data-action-log="noteItem.edit"]').click();
    await expect(editor).toHaveValue("https://example.com/only");
    await editor.fill("https://example.com/changed");
    await editor.press("Enter");
    await expect(
      note.getByRole("link", {
        name: "https://example.com/changed",
        exact: true,
      }),
    ).toBeVisible();
    await page.reload();
    await expect(
      note.getByRole("link", {
        name: "https://example.com/changed",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      note.getByRole("button", {
        name: "изменено",
        exact: true,
      }),
    ).toBeVisible();

    await note
      .getByRole("button", {
        name: "Note actions",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: "Select items",
        exact: true,
      })
      .click();
    await expect(note.getByRole("link")).toHaveCount(0);
    const selection = note.getByRole("checkbox", {
      name: `Select note item ${changedValue}`,
      exact: true,
    });
    await selection.click();
    await expect(selection).toBeChecked();
    await expect(note.getByRole("textbox")).toHaveCount(0);
    expect(errors).toEqual([]);
  },
);
