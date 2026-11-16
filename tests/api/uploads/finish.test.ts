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

describe("POST uploads finish", () => {
  let Cookie: string;
  beforeAll(async () => {
    ({ Cookie } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    }));
  });

  describe("other", () => {
    it("publishes empty originals and returns one stable result for concurrent finishes", async () => {
      const bytes = new Uint8Array();
      const file = FilesHelper.createBaseData({
        size: 0,
      });
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      await FilesHelper.bind(Cookie, file.id, bytes);
      const results = await Promise.all(
        Array.from(
          {
            length: 3,
          },
          () =>
            ApiHelper.fetch(FILE_ENDPOINTS.FINISH(file.id), {
              method: "POST",
              headers: {
                Cookie,
              },
            }),
        ),
      );
      expect(results.map((response) => response.status)).toEqual([
        200,
        200,
        200,
      ]);
      expect(
        await Promise.all(results.map((response) => response.json())),
      ).toEqual(
        Array.from(
          {
            length: 3,
          },
          () => ({
            fileId: file.id,
          }),
        ),
      );
      const content = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
        },
      });
      expect(content.status).toBe(200);
      expect((await content.arrayBuffer()).byteLength).toBe(0);
    });

    it("rejects incomplete contents and equally sized changed contents", async () => {
      const file = FilesHelper.createBaseData();
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      await FilesHelper.bind(
        Cookie,
        file.id,
        new Uint8Array([
          1,
          2,
          3,
          4,
        ]),
      );
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.FINISH(file.id), {
            method: "POST",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(409);
      await FilesHelper.send(
        Cookie,
        file.id,
        new Uint8Array([
          1,
          2,
          3,
          5,
        ]),
      );
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.FINISH(file.id), {
            method: "POST",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(409);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
      const identity = await ApiHelper.fetch(
        FILE_ENDPOINTS.FINGERPRINT(file.id),
        {
          method: "PUT",
          headers: {
            Cookie,
          },
          body: JSON.stringify({
            fingerprint: "0".repeat(64),
          }),
        },
      );
      expect(identity.status).toBe(409);
    });
  });
});
