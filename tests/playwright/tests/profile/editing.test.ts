import { expect } from "@playwright/test";

import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("edits, normalizes and reloads the complete private profile", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page, user, Cookie } = authenticated;
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await expect(
    page.getByRole("heading", {
      name: `Profile ${user.username}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Full name", {
      exact: true,
    })
    .fill("Alex E2E");
  await page
    .getByLabel("Date of birth", {
      exact: true,
    })
    .fill("2000-02-29");
  await page
    .getByRole("combobox", {
      name: "Sex",
      exact: true,
    })
    .click();
  await page
    .getByRole("option", {
      name: "Female",
      exact: true,
    })
    .click();
  await page
    .getByRole("textbox", {
      name: "About me",
      exact: true,
    })
    .fill("First line\nSecond line");
  async function fillEntry(
    title: string,
    field: string,
    label: string,
    value: string,
  ) {
    const group = page.getByRole("group", {
      name: title,
      exact: true,
    });
    await group
      .getByRole("button", {
        name: "Add",
        exact: true,
      })
      .click();
    await group
      .getByLabel("Name", {
        exact: true,
      })
      .fill(label);
    await group
      .getByLabel(field, {
        exact: true,
      })
      .fill(value);
  }
  await fillEntry("Email addresses", "Email", "Personal", "not a mailbox");
  await fillEntry("Phone numbers", "Phone", "Work", "call later");
  await fillEntry("Links", "Link", "Website", "lab4u.ru");
  const emails = page.getByRole("group", {
    name: "Email addresses",
    exact: true,
  });
  await emails
    .getByRole("button", {
      name: "Add",
      exact: true,
    })
    .click();
  await emails
    .getByLabel("Name", {
      exact: true,
    })
    .last()
    .fill("Discard blank");
  await page
    .getByRole("button", {
      name: "Save",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Edit",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "not a mailbox",
      exact: true,
    }),
  ).toHaveAttribute("href", "mailto:not a mailbox");
  await expect(
    page.getByRole("link", {
      name: "call later",
      exact: true,
    }),
  ).toHaveAttribute("href", "tel:call later");
  await expect(
    page.getByText("Discard blank", {
      exact: true,
    }),
  ).toHaveCount(0);
  const data = await UserProfilesHelper.get(Cookie);
  expect(data).toMatchObject({
    fullname: "Alex E2E",
    birthDate: "2000-02-29",
    gender: "female",
    about: "First line\nSecond line",
    emails: [
      {
        label: "Personal",
        value: "not a mailbox",
      },
    ],
    links: [
      {
        label: "Website",
        value: "lab4u.ru",
      },
    ],
  });
  await page.reload();
  await waitForNuxtHydration(page);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(
    page.getByText("Alex E2E", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("February 29, 2000", {
      exact: true,
    }),
  ).toBeVisible();
  const website = page.getByRole("link", {
    name: "lab4u.ru",
    exact: true,
  });
  await expect(website).toHaveAttribute("target", "_blank");
  await expect(website).toHaveAttribute("href", "https://lab4u.ru");
  await expect(website).toHaveCSS("text-decoration-line", "underline");
  await page.context().route("https://lab4u.ru/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Example</title>",
    }),
  );
  const popupPromise = page.waitForEvent("popup");
  await website.click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  await expect(popup).toHaveURL("https://lab4u.ru/");
  expect(await popup.evaluate(() => window.opener)).toBeNull();
  await popup.close();
  await page.goto("/ru/profile");
  await waitForNuxtHydration(page);
  await expect(
    page.getByRole("link", {
      name: "lab4u.ru",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://lab4u.ru");
  await expect(
    page.getByText("29 февраля 2000 г.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Редактировать",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Дата рождения", {
      exact: true,
    }),
  ).toHaveValue("2000-02-29");
  await expect(
    page
      .getByRole("group", {
        name: "Ссылки",
        exact: true,
      })
      .getByLabel("Ссылка", {
        exact: true,
      }),
  ).toHaveValue("lab4u.ru");
  await page
    .getByRole("button", {
      name: "Отменить",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("29 февраля 2000 г.", {
      exact: true,
    }),
  ).toBeVisible();
});
