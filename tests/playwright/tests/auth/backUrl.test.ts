import { expect } from "@playwright/test";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import usernameFromSpec from "~~/tests/playwright/helpers/username.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;
const RETURN_URL = "/en/settings/notifications?source=auth#preferences";

test(
  "returns to a protected route after logging in",
  {
    tag: [
      "@auth",
      "@settings",
    ],
  },
  async ({ page }, testInfo) => {
    const password = ApiHelper.generate();
    const username = usernameFromSpec(
      testInfo.file,
      String(testInfo.project.metadata["abbreviation"]),
    );
    await UsersHelper.register({
      password,
      username,
    });

    await page.goto("/en/");
    await page.waitForFunction(() => {
      const nuxtRoot = document.querySelector("#__better");
      return nuxtRoot !== null && "__vue_app__" in nuxtRoot;
    });
    await page.evaluate(async (returnUrl) => {
      const nuxtRoot = document.querySelector("#__better") as HTMLElement & {
        __vue_app__?: {
          config: {
            globalProperties: {
              $router?: {
                push: (location: string) => Promise<void>;
              };
            };
          };
        };
      };
      const router = nuxtRoot?.__vue_app__?.config.globalProperties.$router;
      if (!router) {
        throw new Error("Nuxt router is unavailable");
      }

      await router.push(returnUrl);
    }, RETURN_URL);

    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/en/auth" &&
        url.searchParams.get("backUrl") === RETURN_URL,
    );

    await page.getByLabel("Username").fill(username);
    await page
      .getByLabel("Password", {
        exact: true,
      })
      .fill(password);
    await page
      .getByRole("form", {
        name: "Log in",
      })
      .getByRole("button", {
        name: "Log in",
      })
      .click();

    await expect(page).toHaveURL(
      (url) => `${url.pathname}${url.search}${url.hash}` === RETURN_URL,
    );

    await page.goBack();
    await expect(page).toHaveURL(HOME_URL_REGEX);
  },
);
