import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type BrowserContext, chromium, expect } from "@playwright/test";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import waitForSource from "~~/tests/playwright/helpers/waitForUploadSource.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "automatically resumes only remaining bytes after a full browser restart",
  {
    tag: [
      "@space/notes",
      "@files",
    ],
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, user } = authenticated;
    const spaceId = await SpacesHelper.notes.createOne(Cookie, user.id);
    await NotesHelper.createOne(spaceId, Cookie, {
      name: "Restart recovery",
    });
    const profile = await mkdtemp(join(tmpdir(), "better-upload-recovery-"));
    const baseURL = String(testInfo.project.use.baseURL);
    const state = await authenticated.page.context().storageState();
    let context: BrowserContext | null = null;
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    try {
      context = await chromium.launchPersistentContext(profile, {
        baseURL,
        viewport: testInfo.project.use.viewport ?? {
          width: 1440,
          height: 900,
        },
        colorScheme: testInfo.project.use.colorScheme ?? "light",
      });
      await context.addCookies(
        state.cookies.map((cookie) => ({
          ...cookie,
          expires: Math.floor(Date.now() / 1000) + 3600,
        })),
      );
      const page = context.pages()[0] ?? (await context.newPage());
      let accepted = false;
      await page.route("**/api/uploads/*/data", async (route) => {
        if (route.request().method() !== "PATCH") {
          await route.continue();
          return;
        }
        const response = await route.fetch();
        accepted = response.status() === 204;
        await gate;
        await route
          .fulfill({
            response,
          })
          .catch(() => undefined);
      });
      await page.goto("/en");
      const note = page
        .getByRole("heading", {
          name: "Restart recovery",
          exact: true,
        })
        .locator("xpath=ancestor::li[1]");
      await note
        .getByRole("button", {
          name: "Add note item",
          exact: true,
        })
        .click();
      const reservation = page.waitForResponse(
        (response) =>
          response.url().endsWith("/api/notes/uploads") &&
          response.request().method() === "POST",
      );
      const bytes = Buffer.alloc(10 * 1024 * 1024, 17);
      await note.locator('input[type="file"]').setInputFiles({
        name: "restart.bin",
        mimeType: "application/octet-stream",
        buffer: bytes,
      });
      const [record] = await (await reservation).json();
      await waitForSource(page, user.id, record.id, bytes.length);
      await expect.poll(() => accepted).toBe(true);
      const closing = context.close();
      release?.();
      await closing;
      context = null;
      const before = await ApiHelper.fetch(
        FILE_ENDPOINTS.TRANSPORT(record.id),
        {
          method: "HEAD",
          headers: {
            Cookie,
            "Tus-Resumable": "1.0.0",
          },
        },
      );
      expect(before.headers.get("Upload-Offset")).toBe("8388608");
      context = await chromium.launchPersistentContext(profile, {
        baseURL,
        viewport: testInfo.project.use.viewport ?? {
          width: 1440,
          height: 900,
        },
        colorScheme: testInfo.project.use.colorScheme ?? "light",
      });
      const continued = context.pages()[0] ?? (await context.newPage());
      const sent: {
        offset: string | undefined;
        size: number;
      }[] = [];
      continued.on("response", (response) => {
        const request = response.request();
        if (
          request.method() === "PATCH" &&
          request.url().endsWith(`/uploads/${record.id}/data`)
        ) {
          const offset = request.headers()["upload-offset"];
          sent.push({
            offset,
            size: Number(response.headers()["upload-offset"]) - Number(offset),
          });
        }
      });
      await continued.goto("/en");
      await expect(
        continued.getByRole("link", {
          name: "restart.bin",
          exact: false,
        }),
      ).toBeVisible();
      expect(sent).toEqual([
        {
          offset: "8388608",
          size: 2 * 1024 * 1024,
        },
      ]);
      const original = await ApiHelper.fetch(
        FILE_ENDPOINTS.CONTENT(record.id),
        {
          headers: {
            Cookie,
          },
        },
      );
      expect(Buffer.from(await original.arrayBuffer())).toEqual(bytes);
      await expect(
        continued.getByText("Select file to continue", {
          exact: true,
        }),
      ).toHaveCount(0);
    } finally {
      release?.();
      await context?.close();
      await rm(profile, {
        recursive: true,
        force: true,
      });
    }
  },
);
