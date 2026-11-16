/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeAll, describe, expect, it } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("POST uploads", () => {
  let Cookie: string;
  beforeAll(async () => {
    ({ Cookie } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    }));
  });

  describe("auth", () => {
    it("requires authentication before accepting metadata", async () => {
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            body: JSON.stringify({
              files: [
                FilesHelper.createBaseData(),
              ],
            }),
          })
        ).status,
      ).toBe(401);
    });
  });

  describe("other", () => {
    it("rolls back the entire reservation batch if one identity belongs to another owner", async () => {
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const existing = FilesHelper.createBaseData();
      const fresh = FilesHelper.createBaseData();
      await FilesHelper.reserve(foreign.Cookie, [
        existing,
      ]);
      const response = await ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
        method: "POST",
        headers: {
          Cookie,
        },
        body: JSON.stringify({
          files: [
            fresh,
            existing,
          ],
        }),
      });
      expect(response.status).toBe(404);
      expect(await FilesHelper.getStateFromDb(fresh.id)).toEqual({
        file: null,
        upload: null,
      });
      expect(
        (await FilesHelper.getStateFromDb(existing.id)).upload?.userId,
      ).toBe(foreign.user.id);
    });
    it("reserves an ordered batch idempotently without leaking owner or feature fields", async () => {
      const files = [
        FilesHelper.createBaseData({
          size: 0,
        }),
        FilesHelper.createBaseData(),
      ];
      const first = await FilesHelper.reserve(Cookie, files);
      expect(first.map((file) => file.id)).toEqual(
        files.map((file) => file.id),
      );
      expect(await FilesHelper.reserve(Cookie, files)).toEqual(first);
      for (const file of first) {
        expect(file).toMatchObject({
          fingerprint: null,
          fileId: null,
          offset: 0,
        });
        expect(file).not.toHaveProperty("userId");
        expect(file).not.toHaveProperty("consumer");
        expect(file).not.toHaveProperty("noteId");
      }
    });

    it("rejects empty, duplicate and injected consumer metadata", async () => {
      const file = FilesHelper.createBaseData();
      const results = await Promise.all(
        [
          {
            files: [],
          },
          {
            files: [
              file,
              file,
            ],
          },
          {
            files: [
              file,
            ],
            consumer: "notes",
          },
        ].map((body) =>
          ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
            method: "POST",
            headers: {
              Cookie,
            },
            body: JSON.stringify(body),
          }),
        ),
      );
      expect(results.map((response) => response.status)).toEqual([
        400,
        400,
        400,
      ]);
    });

    it("does not reuse a resource with changed descriptors or another owner", async () => {
      const file = FilesHelper.createBaseData();
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const results = await Promise.all([
        ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
          method: "POST",
          headers: {
            Cookie,
          },
          body: JSON.stringify({
            files: [
              {
                ...file,
                name: "changed",
              },
            ],
          }),
        }),
        ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
          method: "POST",
          headers: {
            Cookie: foreign.Cookie,
          },
          body: JSON.stringify({
            files: [
              file,
            ],
          }),
        }),
      ]);
      expect(results.map((response) => response.status)).toEqual([
        404,
        404,
      ]);
    });
  });
});
