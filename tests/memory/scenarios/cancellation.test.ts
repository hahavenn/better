import { expect } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "../fixtures.js";

test(
  "releases cancellation bookkeeping without ending the session",
  {
    tag: [
      "@files",
      "@space/notes",
    ],
  },
  async ({ authenticated, checkMemory }, testInfo) => {
    const { page, Cookie, user } = authenticated;
    await UserSettingsHelper.update(Cookie, {
      acknowledgedSpaceTutorials: [
        "notes",
      ],
      successToastsEnabled: false,
      infoToastsEnabled: false,
    });
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    await NotesHelper.createOne(spaceId, Cookie, {
      name: "Cancelled upload",
    });
    await page.route("**/api/uploads/*/fingerprint", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: '{"message":"Unavailable"}',
      }),
    );
    await page.goto("/en");
    await waitForNuxtHydration(page);
    await page
      .getByRole("button", {
        name: "Add note item",
        exact: true,
      })
      .click();
    const panel = page.getByRole("complementary", {
      name: "Uploads",
      exact: true,
    });
    const cancelled: string[] = [];
    const checkpoints: {
      cycles: number;
      retained: number;
    }[] = [];
    const cdp = await page.context().newCDPSession(page);
    try {
      await checkMemory(async () => {
        const fingerprint = page.waitForRequest("**/api/uploads/*/fingerprint");
        // Native events avoid automation-held input handles retaining detached forms.
        await page
          .locator('input[type="file"]')
          .first()
          .evaluate((input: HTMLInputElement) => {
            const selection = new DataTransfer();
            selection.items.add(
              new File(
                [
                  new Uint8Array(1024 * 1024),
                ],
                "cancel.bin",
                {
                  type: "application/octet-stream",
                },
              ),
            );
            input.files = selection.files;
            input.dispatchEvent(
              new Event("change", {
                bubbles: true,
              }),
            );
          });
        const request = await fingerprint;
        const id = new URL(request.url()).pathname.split("/")[3];
        expect(id).toBeTruthy();
        cancelled.push(id ?? "");
        await panel
          .getByRole("button", {
            name: "Cancel upload",
            exact: true,
          })
          .click();
        await page
          .getByRole("alertdialog")
          .getByRole("button", {
            name: "Cancel upload",
            exact: true,
          })
          .click();
        await expect(panel).toHaveCount(0);
        if (
          [
            10,
            30,
            50,
          ].includes(cancelled.length)
        ) {
          await page.waitForLoadState("networkidle");
          await cdp.send("Runtime.discardConsoleEntries");
          await cdp.send("HeapProfiler.collectGarbage");
          const objectGroup = "cancelled-upload-collections";
          try {
            const prototype = await cdp.send("Runtime.evaluate", {
              expression: "Set.prototype",
              objectGroup,
            });
            if (!prototype.result.objectId) {
              throw new Error("Missing Set prototype handle");
            }
            const collections = await cdp.send("Runtime.queryObjects", {
              prototypeObjectId: prototype.result.objectId,
              objectGroup,
            });
            if (!collections.objects.objectId) {
              throw new Error("Missing live collection handles");
            }
            const result = await cdp.send("Runtime.callFunctionOn", {
              objectId: collections.objects.objectId,
              functionDeclaration:
                "function(ids) { return this.reduce((count, collection) => count + ids.filter(id => collection.has(id)).length, 0); }",
              arguments: [
                {
                  value: cancelled,
                },
              ],
              returnByValue: true,
            });
            expect(result.exceptionDetails).toBeUndefined();
            const retained: number = result.result.value;
            checkpoints.push({
              cycles: cancelled.length,
              retained,
            });
            // A heap budget alone cannot catch a few dozen retained UUID strings.
            expect(
              retained,
              "Cancelled IDs must leave live Sets after recovery finishes",
            ).toBe(0);
          } finally {
            await cdp.send("Runtime.releaseObjectGroup", {
              objectGroup,
            });
          }
        }
      });
    } finally {
      await testInfo.attach("cancelled-upload-collections", {
        body: JSON.stringify(checkpoints, null, 2),
        contentType: "application/json",
      });
      await cdp.detach();
    }
  },
);
