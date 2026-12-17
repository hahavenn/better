/**
 * Administrative storage policy and shared upload admission.
 *
 * @module-tag admin
 * @module-tag files
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type {
  StorageOverview,
  StorageToUpdate,
} from "~~/shared/types/storage.js";

import { UPLOAD_METADATA_RESERVE_BYTES } from "~~/server/constants/files.js";
import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import {
  STORAGE_DEFAULTS,
  STORAGE_ENDPOINT,
} from "~~/shared/constants/storage.js";
import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { storageSettingsTable } from "~~/server/db/schemas/storageSettings.js";

import db from "~~/server/db/index.js";

let Cookie: string;
let password: string;
const uploads = new Set<string>();
const POLICY = {
  maxFileBytes: 50_000,
  maxStorageBytes: 60_000,
  reserveBytes: 0,
  revision: 0,
};
async function overview(): Promise<StorageOverview> {
  const response = await ApiHelper.fetch(STORAGE_ENDPOINT, {
    headers: {
      Cookie,
    },
  });
  expect(response.status).toBe(200);
  return await response.json();
}
function update(input: StorageToUpdate) {
  return ApiHelper.fetch(STORAGE_ENDPOINT, {
    method: "PATCH",
    headers: {
      Cookie,
    },
    body: JSON.stringify(input),
  });
}
beforeAll(async () => {
  password = ApiHelper.generate();
  const account = await UsersHelper.register({
    username: ApiHelper.generate(),
    password,
  });
  Cookie = account.Cookie;
  await GroupsHelper.add(account.user.id, USER_GROUP_IDS.ADMIN);
});
beforeEach(async () => {
  await db.delete(storageSettingsTable);
});
afterEach(async () => {
  await Promise.all(
    [
      ...uploads,
    ].map(async (id) => {
      const response = await ApiHelper.fetch(FILE_ENDPOINTS.UPLOAD(id), {
        method: "DELETE",
        headers: {
          Cookie,
        },
      });
      expect(response.status).toBe(204);
    }),
  );
  uploads.clear();
  await db.delete(storageSettingsTable);
});

describe(STORAGE_ENDPOINT, () => {
  describe("auth", () => {
    it("denies anonymous and ordinary users on both methods without disclosing capacity", async () => {
      const ordinary = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      await Promise.all(
        (
          [
            "GET",
            "PATCH",
          ] as const
        ).map(async (method) => {
          expect(
            (
              await ApiHelper.fetch(STORAGE_ENDPOINT, {
                method,
              })
            ).status,
          ).toBe(401);
          expect(
            (
              await ApiHelper.fetch(STORAGE_ENDPOINT, {
                method,
                headers: {
                  Cookie: ordinary.Cookie,
                },
              })
            ).status,
          ).toBe(403);
        }),
      );
    });
    it("checks the current password in the mutation, preserves settings and keeps the session usable", async () => {
      expect(
        (
          await update({
            ...POLICY,
            password: "wrong-password",
          })
        ).status,
      ).toBe(403);
      expect((await overview()).settings).toEqual({
        ...STORAGE_DEFAULTS,
        revision: 0,
      });
    });
  });
  describe("combined", () => {
    it("persists exactly one concurrent revision and rejects stale forms", async () => {
      const responses = await Promise.all([
        update({
          ...POLICY,
          password,
        }),
        update({
          ...POLICY,
          password,
        }),
      ]);
      expect(responses.map((r) => r.status).toSorted()).toEqual([
        200,
        409,
      ]);
      const current = await overview();
      expect(current.settings).toEqual({
        ...POLICY,
        revision: 1,
      });
      expect(JSON.stringify(current)).not.toContain(password);
      expect(
        (
          await update({
            ...POLICY,
            password,
          })
        ).status,
      ).toBe(409);
    });
    it("enforces file size, serializes quota promises, retains accepted retries and releases cancellation", async () => {
      expect(
        (
          await update({
            ...POLICY,
            password,
          })
        ).status,
      ).toBe(200);
      const files = [
        FilesHelper.createBaseData({
          size: 40_000,
        }),
        FilesHelper.createBaseData({
          size: 40_000,
        }),
      ];
      const reserve = (file: (typeof files)[number]) =>
        ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
          method: "POST",
          headers: {
            Cookie,
          },
          body: JSON.stringify({
            files: [
              file,
            ],
          }),
        });
      const responses = await Promise.all(files.map(reserve));
      for (const [index, response] of responses.entries()) {
        const file = files[index];
        if (response.status === 201 && file) {
          uploads.add(file.id);
        }
      }
      expect(responses.map((r) => r.status).toSorted()).toEqual([
        201,
        507,
      ]);
      const accepted = files.find((file) => uploads.has(file.id));
      if (!accepted) {
        throw new Error("Missing accepted upload");
      }
      const current = await overview();
      expect(current.capacity?.reservedBytes).toBe(
        40_000 + UPLOAD_METADATA_RESERVE_BYTES,
      );
      expect(
        (
          await update({
            ...POLICY,
            maxStorageBytes: 50_000,
            revision: 1,
            password,
          })
        ).status,
      ).toBe(422);
      expect(
        (
          await reserve(
            FilesHelper.createBaseData({
              size: 50_001,
            }),
          )
        ).status,
      ).toBe(413);
      expect(
        (
          await update({
            ...POLICY,
            maxFileBytes: 1,
            revision: 1,
            password,
          })
        ).status,
      ).toBe(200);
      expect((await reserve(accepted)).status).toBe(201);
      await FilesHelper.bind(Cookie, accepted.id, new Uint8Array(40_000));
      await FilesHelper.send(
        Cookie,
        accepted.id,
        new Uint8Array([
          1,
          2,
          3,
          4,
        ]),
      );
      const partial = await overview();
      expect(partial.capacity?.usedBytes).toBeGreaterThanOrEqual(4);
      expect(partial.capacity?.reservedBytes).toBeLessThan(
        current.capacity?.reservedBytes ?? 0,
      );
      const cancelled = await ApiHelper.fetch(
        FILE_ENDPOINTS.UPLOAD(accepted.id),
        {
          method: "DELETE",
          headers: {
            Cookie,
          },
        },
      );
      expect(cancelled.status).toBe(204);
      uploads.delete(accepted.id);
      expect((await overview()).capacity?.reservedBytes).toBe(0);
    });
  });
  describe("other", () => {
    it("returns uncached defaults and independently measured database size", async () => {
      const response = await ApiHelper.fetch(STORAGE_ENDPOINT, {
        headers: {
          Cookie,
        },
      });
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      const result: StorageOverview = await response.json();
      expect(result.settings).toEqual({
        ...STORAGE_DEFAULTS,
        revision: 0,
      });
      expect(result.databaseBytes).toBeGreaterThan(0);
      expect(result.capacity?.diskTotalBytes).toBeGreaterThan(0);
    });
    it("rejects invalid bodies and impossible reserves without changing defaults", async () => {
      await Promise.all(
        [
          {
            extra: true,
          },
          {
            maxFileBytes: 0,
          },
          {
            maxFileBytes: 60_001,
          },
          {
            reserveBytes: -1,
          },
          {
            password: "",
          },
        ].map(async (changes) => {
          const response = await ApiHelper.fetch(STORAGE_ENDPOINT, {
            method: "PATCH",
            headers: {
              Cookie,
            },
            body: JSON.stringify({
              ...POLICY,
              password,
              ...changes,
            }),
          });
          expect(response.status).toBe(422);
        }),
      );
      const current = await overview();
      expect(
        (
          await update({
            ...POLICY,
            password,
            reserveBytes: (current.capacity?.diskFreeBytes ?? 0) + 1,
          })
        ).status,
      ).toBe(422);
      expect((await overview()).settings).toEqual({
        ...STORAGE_DEFAULTS,
        revision: 0,
      });
    });
  });
});
