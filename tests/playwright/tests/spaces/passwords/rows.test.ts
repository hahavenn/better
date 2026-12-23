import { expect } from "@playwright/test";

import create from "~~/tests/helpers/spaces/passwords/__createOne.js";
import open from "~~/tests/helpers/spaces/values/passwords/__open.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("shows masked entries and opens an editable record from its actions", {
  tag: [
    "@space/passwords",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page, user } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceTutorials: [
      "passwords",
    ],
  });
  const id = await create(Cookie, user.id);
  const vault = await open(Cookie, id);
  const fields = {
    login: "alex@example.org",
    password: "Synthetic fixture",
    description: "Personal email",
  };
  await vault.send("create", {
    ...vault.operation(),
    fields,
  });
  await vault.send("create", {
    ...vault.operation(),
    fields: {
      ...fields,
      login: "reader",
      description: "City library",
    },
  });
  let reads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/passwords/page")) {
      reads++;
    }
  });
  await page.goto("/en");
  const login = page.getByText("reader", {
    exact: true,
  });
  await expect(login).toBeVisible();
  await expect(page.getByText(fields.password)).toHaveCount(0);
  await capture(page, "entries.png");

  const search = page.getByPlaceholder("Search login and description");
  await search.fill("CITY+Library");
  await expect(page.getByText(fields.login)).toHaveCount(0);
  await expect(login).toBeVisible();
  expect(reads).toBe(1);
  const action = (name: string) =>
    page.locator(`[data-action-log="passwords.${name}"]:visible`).first();
  if (await action("details").isVisible()) {
    await action("details").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await capture(page, "details.png");
  }
  await action("menu.toggle").click();
  await action("edit").click();
  await page
    .getByPlaceholder("Login", {
      exact: true,
    })
    .fill("library-user");
  await action("save").click();
  await expect(
    page
      .getByText("library-user", {
        exact: true,
      })
      .first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("library-user", {
      exact: true,
    }),
  ).toBeVisible();
});
