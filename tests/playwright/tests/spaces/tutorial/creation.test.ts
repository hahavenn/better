import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_ROUTE_REGEX = /\/en\/?\?space=[\da-f-]+$/;

test(
  "explains creation, waits for a real type selection and creates only on explicit submission",
  {
    tag: [
      "@spaces",
      "@settings",
    ],
  },
  async ({ authenticated }, testInfo) => {
    const { page } = authenticated;
    await page.goto("/en");
    await waitForNuxtHydration(page);
    await page.locator('[data-action-log="space.create.open"]:visible').click();
    const offer = page.getByRole("region", {
      name: "Space creation tutorial offer",
    });
    await expect(offer).toBeVisible();
    await offer
      .getByRole("button", {
        name: "Start tutorial",
      })
      .click();
    let tutorial = page.getByRole("dialog", {
      name: "What is a space?",
    });
    await expect(tutorial).toBeVisible();
    await expect(tutorial).toBeInViewport({
      ratio: 1,
    });
    await expect(
      tutorial
        .getByRole("button", {
          name: "Next",
        })
        .locator("svg"),
    ).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    });
    await testInfo.attach("creation-intro", {
      body: await page.screenshot({
        animations: "disabled",
      }),
      contentType: "image/png",
    });
    await tutorial
      .getByRole("button", {
        name: "Next",
      })
      .click();
    tutorial = page.getByRole("dialog", {
      name: "Name and description",
    });
    await expect(tutorial).toBeVisible();
    await page
      .getByLabel("Name", {
        exact: true,
      })
      .fill("My tutorial space");
    await page
      .getByLabel("Description", {
        exact: true,
      })
      .fill("Kept after closing the tutorial");
    await tutorial
      .getByRole("button", {
        name: "Close",
      })
      .click();
    await expect(
      page.getByLabel("Name", {
        exact: true,
      }),
    ).toHaveValue("My tutorial space");
    await page
      .getByRole("button", {
        name: "How do I create a space?",
      })
      .click();
    async function nextFrom(name: string) {
      const step = page.getByRole("dialog", {
        name,
        exact: true,
      });
      await expect(step).toBeVisible();
      await step
        .getByRole("button", {
          name: "Next",
        })
        .click();
    }
    await nextFrom("What is a space?");
    await nextFrom("Name and description");
    await nextFrom("Base settings");

    tutorial = page.getByRole("dialog", {
      name: "Choose a space type",
    });
    await expect(tutorial).toBeVisible();
    await expect(
      tutorial.getByRole("button", {
        name: "Next",
      }),
    ).toBeDisabled();
    await expect(tutorial).toContainText("same or a different type");
    await page
      .getByRole("combobox", {
        name: "Type",
        exact: true,
      })
      .click();
    await page
      .getByRole("option", {
        name: "Notes",
        exact: true,
      })
      .click();
    tutorial = page.getByRole("dialog", {
      name: "Settings for this type",
    });
    await expect(tutorial).toBeVisible();
    await expect(tutorial).toBeInViewport({
      ratio: 1,
    });
    await tutorial
      .getByRole("button", {
        name: "Next",
      })
      .click();
    tutorial = page
      .getByRole("dialog", {
        name: "Create your space",
        exact: true,
      })
      .filter({
        has: page.getByRole("button", {
          name: "Finish",
        }),
      });
    await expect(tutorial).toBeVisible();
    await tutorial
      .getByRole("button", {
        name: "Finish",
      })
      .click();
    await expect(page).toHaveURL((url) => url.pathname === "/en");
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(
      page.getByRole("checkbox", {
        name: "Pin to list",
      }),
    ).not.toBeChecked();
    await expect(
      page.getByLabel("Description", {
        exact: true,
      }),
    ).toHaveValue("Kept after closing the tutorial");
    await page
      .getByRole("button", {
        name: "Create",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(HOME_ROUTE_REGEX);
    await expect(
      page.getByRole("heading", {
        name: "My tutorial space",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", {
        name: "Tutorial offer",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await (await page.request.get("/api/users/me/settings")).json(),
    ).toMatchObject({
      acknowledgedSpaceCreationTutorial: true,
      acknowledgedSpaceTutorials: [],
    });
    await page.locator('[data-action-log="space.create.open"]:visible').click();
    await waitForNuxtHydration(page);
    await expect(offer).toHaveCount(0);
    await page.reload();
    await waitForNuxtHydration(page);
    await page.locator('[data-action-log="space.create.open"]:visible').click();
    await page
      .getByRole("combobox", {
        name: "Type",
        exact: true,
      })
      .click();
    await page
      .getByRole("option", {
        name: "Notes",
        exact: true,
      })
      .click();
    await expect(offer).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "How do I create a space?",
      })
      .click();
    await nextFrom("What is a space?");
    await nextFrom("Name and description");
    await nextFrom("Base settings");

    tutorial = page.getByRole("dialog", {
      name: "Choose a space type",
    });
    await expect(
      tutorial.getByRole("button", {
        name: "Next",
      }),
    ).toBeEnabled();
    await tutorial
      .getByRole("button", {
        name: "Next",
      })
      .click();
    await expect(
      page.getByRole("dialog", {
        name: "Settings for this type",
      }),
    ).toBeVisible();
  },
);
