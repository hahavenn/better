import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "selects spaces from a filled dropdown beside the scrolling tabs and keeps the mobile select",
  {
    tag: "@spaces",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceTutorials: [
        "notes",
      ],
    });
    await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Pinned space",
          description: null,
          createdAt: "2026-11-27T00:00:00.000Z",
          updatedAt: "2026-11-27T00:00:00.000Z",
          baseSettings: {
            pinned: true,
            deleteRequiresPassword: false,
          },
        }),
        SpacesHelper.notes.createBaseData(user.id, {
          name: "First space",
          description: null,
          createdAt: "2026-11-27T00:00:00.001Z",
          updatedAt: "2026-11-27T00:00:00.001Z",
        }),
      ],
      Cookie,
    );
    await page.goto("/en");

    const isMobile = testInfo.project.name.startsWith("mobile");
    const trigger = page.getByRole("button", {
      name: "Spaces",
      exact: true,
    });
    const mobileSelect = page.getByRole("combobox", {
      name: "Spaces",
    });
    const tablist = page.getByRole("tablist", {
      name: "Spaces",
    });
    const group = page.getByRole("group", {
      name: "Spaces",
      exact: true,
    });

    if (isMobile) {
      await expect(trigger).toHaveCount(0);
      await expect(mobileSelect).toHaveCount(1);
      await expect(tablist).toHaveCount(0);
    } else {
      await expect(trigger).toBeVisible();
      await expect(mobileSelect).toHaveCount(0);
      await expect(tablist.getByRole("tab")).toHaveCount(2);
      expect(
        await tablist.evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        ),
      ).toBe(0);
      await expect(
        page.getByRole("button", {
          name: "Scroll spaces left",
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", {
          name: "Scroll spaces right",
          exact: true,
        }),
      ).toHaveCount(0);
      expect(
        await trigger.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        ),
      ).toBe(
        await page
          .locator('[data-action-log="space.create.open"]')
          .evaluate((element) => getComputedStyle(element).backgroundColor),
      );
      await trigger.focus();
      await trigger.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(group.getByRole("button")).toHaveText([
        "Pinned space",
        "First space",
      ]);
      const current = group.getByRole("button", {
        pressed: true,
      });
      await expect(current).toBeFocused();
      await current.press("Escape");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    }

    const lastName =
      "Last space with a long name to verify dropdown truncation and selection";
    await SpacesHelper.create(
      Array.from(
        {
          length: 14,
        },
        (_, index) =>
          SpacesHelper.notes.createBaseData(user.id, {
            name: index === 13 ? lastName : `Extra space ${index + 1}`,
            description: null,
            createdAt: new Date(
              Date.UTC(2026, 10, 27, 0, 0, 0, index + 2),
            ).toISOString(),
            updatedAt: new Date(
              Date.UTC(2026, 10, 27, 0, 0, 0, index + 2),
            ).toISOString(),
          }),
      ),
      Cookie,
    );
    await page.reload();

    if (isMobile) {
      await expect(trigger).toHaveCount(0);
      await mobileSelect.click();
      const listbox = page.getByRole("listbox", {
        name: "Spaces",
      });
      const viewportHeight = page.viewportSize()?.height ?? 0;
      expect((await listbox.boundingBox())?.height).toBeLessThanOrEqual(
        viewportHeight / 2,
      );
      await expect
        .poll(() =>
          listbox.evaluate(
            (element) => element.scrollHeight - element.clientHeight,
          ),
        )
        .toBeGreaterThan(0);
      await mobileSelect.press("End");
      await expect
        .poll(() => listbox.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(0);
      await capture(page, "mobile-space-list.png");
      const viewport = page.viewportSize();
      if (!viewport) {
        throw new Error("Expected a configured viewport");
      }
      await page.setViewportSize({
        width: viewport.width,
        height: 600,
      });
      expect((await listbox.boundingBox())?.height).toBeLessThanOrEqual(300);
      await page.setViewportSize(viewport);
      await page
        .getByRole("option", {
          name: lastName,
          exact: true,
        })
        .click();
      await expect(mobileSelect).toHaveAttribute("aria-expanded", "false");
      await expect(mobileSelect).toContainText(lastName);
    } else {
      await expect(tablist.getByRole("tab")).toHaveCount(16);
      await tablist
        .getByRole("tab", {
          name: "First space",
          exact: true,
        })
        .click();
      await expect
        .poll(() =>
          tablist.evaluate(
            (element) => element.scrollWidth - element.clientWidth,
          ),
        )
        .toBeGreaterThan(0);
      const triggerBox = await trigger.boundingBox();
      await tablist.evaluate((element) =>
        element.scrollTo({
          left: element.scrollWidth,
          behavior: "instant",
        }),
      );
      await expect(trigger).toBeVisible();
      expect((await trigger.boundingBox())?.x).toBe(triggerBox?.x);
      await trigger.click();
      await expect(group.getByRole("button")).toHaveCount(16);
      const lastChoice = group.getByRole("button", {
        name: lastName,
        exact: true,
      });
      await lastChoice.scrollIntoViewIfNeeded();
      await expect(lastChoice).toBeVisible();
      const choiceBox = await lastChoice.boundingBox();
      expect(
        await lastChoice.evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        ),
      ).toBe(0);
      expect(choiceBox?.width).toBeGreaterThan(triggerBox?.width ?? 0);
      expect((choiceBox?.x ?? 0) + (choiceBox?.width ?? 0)).toBeLessThanOrEqual(
        page.viewportSize()?.width ?? 0,
      );
      await capture(page, "space-list-dropdown.png");
      await lastChoice.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(
        tablist.getByRole("tab", {
          name: lastName,
          selected: true,
        }),
      ).toBeFocused();

      await trigger.click();
      await expect(
        group.getByRole("button", {
          name: lastName,
          pressed: true,
        }),
      ).toBeFocused();
      await group
        .getByRole("button", {
          pressed: true,
        })
        .press("Home");
      await group
        .getByRole("button", {
          name: "Pinned space",
          exact: true,
        })
        .press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(
        tablist.getByRole("tab", {
          name: "Pinned space",
          selected: true,
        }),
      ).toBeVisible();
      await trigger.click();
      await page.getByRole("banner").click({
        position: {
          x: 1,
          y: 1,
        },
      });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
    }

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: isMobile ? lastName : "Pinned space",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  },
);
