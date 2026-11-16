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

describe("DELETE upload", () => {
  let Cookie: string;
  beforeAll(async () => {
    ({ Cookie } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    }));
  });

  describe("auth", () => {
    it("does not let another user cancel a reservation", async () => {
      const file = FilesHelper.createBaseData();
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.UPLOAD(file.id), {
            method: "DELETE",
            headers: {
              Cookie: foreign.Cookie,
            },
          })
        ).status,
      ).toBe(404);
      await FilesHelper.bind(Cookie, file.id, new Uint8Array(4));
    });
  });

  describe("other", () => {
    it("removes a partial reservation and prevents resuming or publishing it", async () => {
      const file = FilesHelper.createBaseData();
      await FilesHelper.reserve(Cookie, [
        file,
      ]);
      await FilesHelper.bind(Cookie, file.id, new Uint8Array(4));
      await FilesHelper.send(Cookie, file.id, new Uint8Array(2));
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.UPLOAD(file.id), {
            method: "DELETE",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(204);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(file.id), {
            method: "HEAD",
            headers: {
              Cookie,
              "Tus-Resumable": "1.0.0",
            },
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.FINISH(file.id), {
            method: "POST",
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
    });

    it("never deletes an already published original", async () => {
      const file = await FilesHelper.publish(
        Cookie,
        new Uint8Array([
          1,
          2,
          3,
        ]),
      );
      await ApiHelper.fetch(FILE_ENDPOINTS.UPLOAD(file.id), {
        method: "DELETE",
        headers: {
          Cookie,
        },
      });
      const original = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
        },
      });
      expect(new Uint8Array(await original.arrayBuffer())).toEqual(
        new Uint8Array([
          1,
          2,
          3,
        ]),
      );
    });
  });
});
