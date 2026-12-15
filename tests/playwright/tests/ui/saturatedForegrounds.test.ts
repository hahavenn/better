import { expect, type Locator } from "@playwright/test";

import colors from "~~/tests/playwright/helpers/colors.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps saturated foregrounds readable across live control backgrounds and states", async ({
  page,
}) => {
  await page.goto("/__test/palettes_ui_element");
  await waitForNuxtHydration(page);
  const picker = page.getByRole("combobox", {
    name: "Palette",
    exact: true,
  });
  const inspectPalette = async (palette: string) => {
    await picker.click();
    await page
      .getByRole("option", {
        name: palette,
        exact: true,
      })
      .click();
    await page.mouse.move(0, 0);
    await picker.blur();
    const expected = await colors(page, {
      surface: `--plt-${palette}-surface-text-default`,
      surfaceHover: `--plt-${palette}-surface-text-hover`,
      text: `--plt-${palette}-text-default`,
      hoverText: `--plt-${palette}-text-hover`,
      focusText: `--plt-${palette}-text-focus`,
      activeText: `--plt-${palette}-text-active`,
      bg: `--plt-${palette}-bg-default`,
      hoverBg: `--plt-${palette}-bg-hover`,
      activeBg: `--plt-${palette}-bg-active`,
      focusBg: `--plt-${palette}-bg-focus`,
      disabled: `--plt-${palette}-text-disabled`,
      surfaceBg: "--surface-default",
      hoverBorder: `--plt-${palette}-${palette === "rose" ? "border-hover" : "text-hover"}`,
    });
    const inspectTransparent = async (control: Locator) => {
      await page.mouse.move(0, 0);
      await control.blur();
      await expect(control).toHaveCSS("color", expected.surface);
      await expect(control).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(control.locator("svg")).toHaveCSS("fill", expected.surface);
      await control.hover();
      await expect(control).toHaveCSS("background-color", expected.hoverBg);
      await expect(control).toHaveCSS("color", expected.hoverText);
      await expect(control.locator("svg")).toHaveCSS(
        "fill",
        expected.hoverText,
      );
      await page.mouse.down();
      try {
        await expect(control).toHaveCSS("background-color", expected.activeBg);
        await expect(control.locator("svg")).toHaveCSS(
          "fill",
          expected.activeText,
        );
      } finally {
        await page.mouse.up();
      }
      await page.mouse.move(0, 0);
      await page.keyboard.press("Tab");
      await control.focus();
      await expect(control).toHaveCSS("background-color", expected.focusBg);
      await expect(control).toHaveCSS("color", expected.focusText);
      await expect(control.locator("svg")).toHaveCSS(
        "fill",
        expected.focusText,
      );
      await control.blur();
    };
    await inspectTransparent(
      page.getByRole("button", {
        name: "Surface action",
        exact: true,
      }),
    );
    await inspectTransparent(
      page.getByRole("link", {
        name: "Surface link",
        exact: true,
      }),
    );
    await expect(
      page.getByRole("button", {
        name: "Filled action",
        exact: true,
      }),
    ).toHaveCSS("color", expected.text);
    await Promise.all(
      [
        "Disabled action",
        "Loading action",
      ].map(async (name) => {
        const blocked = page.getByRole("button", {
          name,
          exact: true,
        });
        await expect(blocked).toBeDisabled();
        await expect(blocked).toHaveCSS("color", expected.disabled);
        await expect(blocked.locator("svg")).toHaveCSS(
          "fill",
          expected.disabled,
        );
      }),
    );
    await expect(
      page
        .getByRole("img", {
          name: "Standalone palette icon",
        })
        .locator("svg"),
    ).toHaveCSS("fill", expected.surface);
    await expect(
      page.getByText("Palette caption", {
        exact: true,
      }),
    ).toHaveCSS("color", expected.surface);
    await expect(
      page
        .getByRole("button", {
          name: "Field action",
          exact: true,
        })
        .locator("svg"),
    ).toHaveCSS("fill", expected.text);
    const checkbox = page.getByRole("checkbox", {
      name: "Surface checkbox",
      exact: true,
    });
    await expect(checkbox).toHaveCSS("color", expected.surface);
    await expect(checkbox.locator("svg")).toHaveCSS("fill", expected.text);
    const transparent = page.getByRole("checkbox", {
      name: "Transparent checkbox",
      exact: true,
    });
    await expect(transparent.locator("svg")).toHaveCSS(
      "fill",
      expected.surface,
    );
    await transparent.hover();
    await expect(transparent).toHaveCSS("color", expected.surfaceHover);
    await expect(transparent.locator(".box")).toHaveCSS(
      "border-top-color",
      expected.hoverBorder,
    );
    await expect(transparent.locator("svg")).toHaveCSS(
      "fill",
      expected.hoverText,
    );
    const fullHover = page.getByRole("checkbox", {
      name: "Full hover checkbox",
      exact: true,
    });
    await fullHover.hover();
    await expect(fullHover).toHaveCSS("background-color", expected.hoverBg);
    await expect(fullHover).toHaveCSS("color", expected.hoverText);
    await expect(fullHover.locator(".box")).toHaveCSS(
      "border-top-color",
      expected.hoverBorder,
    );
    await expect(fullHover.locator("svg")).toHaveCSS(
      "fill",
      expected.hoverText,
    );
    const select = page.getByRole("combobox", {
      name: "Surface select",
      exact: true,
    });
    await page.mouse.move(0, 0);
    await expect(select.locator("svg").first()).toHaveCSS(
      "fill",
      expected.surface,
    );
    await expect(
      select
        .getByText("First option", {
          exact: true,
        })
        .first(),
    ).toHaveCSS("color", expected.surface);
    await select.hover();
    await expect(select).toHaveCSS("background-color", expected.surfaceBg);
    await expect(select.locator("svg").first()).toHaveCSS(
      "fill",
      expected.surfaceHover,
    );
    await select.click();
    const active = select.getByRole("option", {
      name: "First option",
      exact: true,
    });
    await expect(
      active.getByText("First option", {
        exact: true,
      }),
    ).toHaveCSS("color", expected.hoverText);
    await Promise.all(
      (await active.locator("svg").all()).map((icon) =>
        expect(icon).toHaveCSS("fill", expected.hoverText),
      ),
    );
    const idle = select.getByRole("option", {
      name: "Second option",
      exact: true,
    });
    await active.hover();
    await expect(
      idle.getByText("Second option", {
        exact: true,
      }),
    ).toHaveCSS("color", expected.surface);
    await expect(idle.locator("svg")).toHaveCSS("fill", expected.surface);
    await idle.hover();
    await expect(
      idle.getByText("Second option", {
        exact: true,
      }),
    ).toHaveCSS("color", expected.hoverText);
    await expect(idle.locator("svg")).toHaveCSS("fill", expected.hoverText);
    await expect(select.locator("svg").first()).toHaveCSS(
      "fill",
      expected.surfaceHover,
    );
    await select.press("Escape");
    const interactive = page.getByRole("combobox", {
      name: "Interactive select",
      exact: true,
    });
    await interactive.hover();
    await expect(interactive).toHaveCSS("background-color", expected.hoverBg);
    await expect(interactive.locator("svg").first()).toHaveCSS(
      "fill",
      expected.hoverText,
    );
    await interactive.click();
    const inactive = interactive.getByRole("option", {
      name: "Second option",
      exact: true,
    });
    await page.mouse.move(0, 0);
    await expect(
      inactive.getByText("Second option", {
        exact: true,
      }),
    ).toHaveCSS("color", expected.surface);
    await expect(inactive.locator("svg")).toHaveCSS("fill", expected.surface);
    await interactive.press("Escape");
    await interactive.blur();
  };
  await inspectPalette("cobalt");
  await inspectPalette("forest");
  await inspectPalette("rose");
});
