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

describe("tus original transfer", () => {
  let Cookie: string;
  beforeAll(async () => {
    ({ Cookie } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    }));
  });

  describe("auth", () => {
    it("denies foreign and unauthenticated HEAD, PATCH and fingerprint requests", async () => {
      const file = FilesHelper.createBaseData();
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const results = await Promise.all(
        [
          "HEAD",
          "PATCH",
        ].flatMap((method) =>
          [
            undefined,
            foreign.Cookie,
          ].map((cookie) =>
            ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(file.id), {
              method,
              headers: cookie
                ? {
                    Cookie: cookie,
                  }
                : {},
            }),
          ),
        ),
      );
      expect(results.map((response) => response.status)).toEqual([
        401,
        404,
        401,
        404,
      ]);
    });
  });

  describe("other", () => {
    it("continues from accepted bytes after a lost response and rejects an old offset", async () => {
      const bytes = new Uint8Array([
        1,
        2,
        3,
        4,
        5,
        6,
      ]);
      const file = FilesHelper.createBaseData({
        size: bytes.length,
      });
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      await FilesHelper.bind(Cookie, file.id, bytes);
      expect(
        await FilesHelper.send(Cookie, file.id, bytes.subarray(0, 3)),
      ).toBe(3);
      const head = await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(file.id), {
        method: "HEAD",
        headers: {
          Cookie,
          "Tus-Resumable": "1.0.0",
        },
      });
      expect(head.status).toBe(200);
      expect(head.headers.get("Upload-Offset")).toBe("3");
      const repeated = await ApiHelper.fetch(
        FILE_ENDPOINTS.TRANSPORT(file.id),
        {
          method: "PATCH",
          headers: {
            Cookie,
            "Content-type": "application/offset+octet-stream",
            "Tus-Resumable": "1.0.0",
            "Upload-Offset": "0",
          },
          body: new Blob([
            bytes.subarray(0, 3),
          ]),
        },
      );
      expect(repeated.status).toBe(409);
      await FilesHelper.bind(Cookie, file.id, bytes);
      expect(
        await FilesHelper.send(Cookie, file.id, bytes.subarray(3), 3),
      ).toBe(6);
      const listed = await ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
        headers: {
          Cookie,
        },
      });
      expect(await listed.json()).toContainEqual(
        expect.objectContaining({
          id: file.id,
          offset: 6,
        }),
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
      ).toBe(200);
      const original = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
        },
      });
      expect(new Uint8Array(await original.arrayBuffer())).toEqual(bytes);
    });

    it("requires an identity and rejects oversized writes without publishing", async () => {
      const file = FilesHelper.createBaseData({
        size: 1,
      });
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      const options = {
        method: "PATCH",
        headers: {
          Cookie,
          "Content-type": "application/offset+octet-stream",
          "Tus-Resumable": "1.0.0",
          "Upload-Offset": "0",
        },
        body: new Blob([
          new Uint8Array([
            1,
            2,
          ]),
        ]),
      };
      expect(
        (await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(file.id), options))
          .status,
      ).toBe(409);
      await FilesHelper.bind(
        Cookie,
        file.id,
        new Uint8Array([
          1,
        ]),
      );
      expect(
        (await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(file.id), options))
          .status,
      ).toBe(413);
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
    });
  });
});
