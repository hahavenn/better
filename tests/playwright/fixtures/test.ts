import type { Page } from "@playwright/test";
import { test as base } from "@playwright/test";

import ApiHelper from "~~/tests/helpers/api/index.js";
import DbHelper from "~~/tests/helpers/db/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import usernameFromSpec from "../helpers/username.js";

type AuthenticatedSession = {
  Cookie: string;
  page: Page;
  password: string;
  user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
};

type Fixtures = {
  authenticated: AuthenticatedSession;
  hideNuxtDevtools: undefined;
  resetDatabase: undefined;
};

const test = base.extend<Fixtures>({
  authenticated: async ({ context, page }, use, testInfo) => {
    const password = ApiHelper.generate();
    const { Cookie, user } = await UsersHelper.register({
      password,
      username: usernameFromSpec(
        testInfo.file,
        String(testInfo.project.metadata["abbreviation"]),
      ),
    });
    const [cookiePair] = Cookie.split(";", 1);
    const separatorIndex = cookiePair?.indexOf("=") ?? -1;
    if (!(cookiePair && separatorIndex > 0)) {
      throw new Error("Registration response did not contain a session cookie");
    }

    const baseURL = test.info().project.use.baseURL;
    if (typeof baseURL !== "string") {
      throw new TypeError("Playwright baseURL must be configured");
    }

    await context.addCookies([
      {
        name: cookiePair.slice(0, separatorIndex),
        url: baseURL,
        value: cookiePair.slice(separatorIndex + 1),
      },
    ]);

    const storageState = await context.storageState();
    await context.clearCookies();
    await context.addCookies(storageState.cookies);

    await use({
      Cookie,
      page,
      password,
      user,
    });
  },
  hideNuxtDevtools: [
    async ({ context }, use) => {
      await context.addInitScript(() => {
        const hide = () => {
          const style = document.createElement("style");
          style.textContent =
            "nuxt-devtools-frame { display: none !important; }";
          document.head.append(style);
        };

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", hide, {
            once: true,
          });
        } else {
          hide();
        }
      });

      await use(undefined);
    },
    {
      auto: true,
    },
  ],
  resetDatabase: [
    async ({ request: _request }, use) => {
      await DbHelper.reset();
      await use(undefined);
    },
    {
      auto: true,
    },
  ],
});

export { test };
