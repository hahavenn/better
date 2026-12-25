import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import repeat from "../helpers/repeat.js";

import { test } from "../fixtures.js";

test("retains the tab diagnostic switch and releases report panels across route changes", {
  tag: [
    "@error-reports",
    "@auth",
  ],
}, async ({ authenticated, checkMemory }) => {
  const { page, user, password } = authenticated;
  const report = page.getByRole("button", {
    name: "Send feedback",
    exact: true,
  });
  const description = page.getByRole("textbox", {
    name: "Description",
    exact: true,
  });

  async function navigate(path: string) {
    await page.evaluate(async (destination) => {
      const root = document.querySelector("#__better") as HTMLElement & {
        __vue_app__?: {
          config: {
            globalProperties: {
              $router?: {
                push: (path: string) => Promise<void>;
              };
            };
          };
        };
      };
      const router = root.__vue_app__?.config.globalProperties.$router;
      if (!router) {
        throw new Error("Nuxt router is unavailable");
      }
      await router.push(destination);
    }, path);
  }

  await page.goto("/en?__errorReports=1");
  await waitForNuxtHydration(page);
  await expect(report).toBeVisible();
  await page
    .getByRole("link", {
      name: "Go to settings",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    (url) => !url.searchParams.has("__errorReports"),
  );
  await expect(report).toBeVisible();
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(report).toBeVisible();
  await page
    .getByRole("combobox", {
      name: "Select language",
      exact: true,
    })
    .click();
  await page
    .getByRole("option", {
      name: "Русский",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Отправить обращение",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("combobox", {
      name: "Выбрать язык",
      exact: true,
    })
    .click();
  await page
    .getByRole("option", {
      name: "English",
      exact: true,
    })
    .click();
  await expect(report).toBeVisible();

  await navigate("/en?__errorReports=0");
  await expect(report).toHaveCount(0);
  await navigate("/en");
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(report).toHaveCount(0);
  const ignoredQueries = [
    "__errorReports",
    "__errorReports=",
    "__errorReports=true",
    "__errorReports=1&__errorReports=1",
  ];
  await repeat(ignoredQueries.length, async (index) => {
    await navigate(`/en?${ignoredQueries[index]}`);
    await expect(report).toHaveCount(0);
  });
  await page.evaluate(() => globalThis.betterActionLogger.enable());
  expect(
    await page.evaluate(() => globalThis.betterActionLogger.isEnabled()),
  ).toBe(false);
  await page
    .getByRole("link", {
      name: "Go to profile page",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Log out",
      exact: true,
    })
    .click();
  await page
    .getByRole("link", {
      name: "Go to authentication page",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Username", {
      exact: true,
    })
    .fill(user.username);
  await page
    .getByLabel("Password", {
      exact: true,
    })
    .fill(password);
  await page
    .getByRole("form", {
      name: "Log in",
      exact: true,
    })
    .getByRole("button", {
      name: "Log in",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("link", {
      name: "Go to profile page",
      exact: true,
    }),
  ).toBeVisible();
  await expect(report).toHaveCount(0);

  await navigate("/en?__errorReports=1");
  await checkMemory(async () => {
    await report.click();
    await description.fill("Keep diagnostic draft");
    await navigate("/en?__errorReports=0");
    await expect(report).toHaveCount(0);
    await expect(description).toHaveCount(0);
    const count = await page.evaluate(
      () => globalThis.betterActionLogger.getActions().length,
    );
    await page.evaluate(() =>
      globalThis.betterActionLogger.add("errorReport.disabledProbe"),
    );
    expect(
      await page.evaluate(
        () => globalThis.betterActionLogger.getActions().length,
      ),
    ).toBe(count);
    await navigate("/en?__errorReports=1");
    await expect(report).toBeVisible();
    await expect(description).toHaveCount(0);
    await report.click();
    await expect(description).toHaveValue("Keep diagnostic draft");
    await page
      .getByRole("button", {
        name: "Close dialog",
      })
      .click();
    await expect(description).toHaveCount(0);
  });
});
