import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import create from "~~/tests/playwright/helpers/passwords/create.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("copies from an unlocked vault and moves the selection into a new space", {
  tag: [
    "@space/passwords",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
    acknowledgedSpaceTutorials: [
      "passwords",
    ],
  });

  const action = (name: string) =>
    page.locator(`[data-action-log="passwords.${name}"]:visible`).first();
  const sourceMaster = "Original test vault";
  const copyMaster = "Destination test vault";
  await create(page, sourceMaster);
  await expect(page).toHaveURL((url) => url.searchParams.has("space"));
  const sourceUrl = page.url();
  const login = page.getByText("transfer-fixture", {
    exact: true,
  });
  await action("add").click();
  await page
    .getByPlaceholder("Login", {
      exact: true,
    })
    .fill("transfer-fixture");
  await page
    .getByPlaceholder("Password", {
      exact: true,
    })
    .fill("Synthetic entry");
  await action("save").click();
  await expect(login).toBeVisible();

  const openMenu = async () => {
    if (await action("details").isVisible()) {
      await action("details").click();
    }
    await action("menu.toggle").click();
  };
  await openMenu();
  await action("copyTo").click();
  const picker = page.getByRole("dialog", {
    name: "Copy to another space",
  });
  await expect(picker.getByRole("combobox")).toHaveCount(0);
  await picker
    .getByRole("button", {
      name: "Create space",
    })
    .click();
  const form = page.getByRole("dialog", {
    name: "Create your space",
  });
  await expect(
    form.getByRole("combobox", {
      name: "Type",
    }),
  ).toHaveAttribute("aria-disabled", "true");
  await form
    .getByRole("button", {
      name: "Cancel",
    })
    .click();
  await expect(picker).toBeVisible();
  await expect(page).toHaveURL(sourceUrl);
  await picker
    .getByRole("button", {
      name: "Create space",
    })
    .click();
  await form
    .getByLabel("Name", {
      exact: true,
    })
    .fill("Protected copy");
  await form
    .getByLabel("Master password", {
      exact: true,
    })
    .fill(copyMaster);
  await form
    .getByLabel("Repeat master password", {
      exact: true,
    })
    .fill(copyMaster);
  await form
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Protected copy",
      exact: true,
    }),
  ).toBeVisible();
  await expect(login).toBeVisible();
  await expect(page).toHaveURL(
    (url) => url.searchParams.has("space") && url.href !== sourceUrl,
  );
  const copyUrl = page.url();

  if (await action("details").isVisible()) {
    await openMenu();
    await page
      .getByRole("button", {
        name: "Select",
        exact: true,
      })
      .click();
  } else {
    await action("select").click();
  }
  await expect(
    page.getByRole("checkbox", {
      name: "Select entry",
    }),
  ).toBeChecked();
  await page
    .getByRole("button", {
      name: "Selected — 1",
    })
    .click();
  await action("selection.move").click();
  const move = page.getByRole("dialog", {
    name: "Move to another space",
  });
  await expect(
    move.getByRole("combobox", {
      name: "Move to:",
    }),
  ).toBeVisible();
  await move
    .getByRole("button", {
      name: "Create space",
    })
    .click();
  await form
    .getByLabel("Name", {
      exact: true,
    })
    .fill("Moved entries");
  await action("master.toggle").click();
  await form
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Moved entries",
      exact: true,
    }),
  ).toBeVisible();
  await expect(login).toBeVisible();

  const unlock = async (url: string, master: string) => {
    await page.goto(url);
    const field = page.getByLabel("Enter master password");
    await field.fill(master);
    await field.press("Enter");
    await expect(
      page.getByPlaceholder("Search login and description"),
    ).toBeEnabled();
  };
  await unlock(copyUrl, copyMaster);
  await expect(page.getByText("Add your first entry")).toBeVisible();
  await expect(login).toHaveCount(0);
  await unlock(sourceUrl, sourceMaster);
  await expect(login).toBeVisible();
});
