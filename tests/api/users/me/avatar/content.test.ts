/**
 * Private avatar publication, authorization and byte reconciliation.
 *
 * @module-tag profile
 */
import { readFile, stat, utimes } from "node:fs/promises";
import { resolve } from "node:path";
import { v4 } from "uuid";
import { describe, expect, it, vi } from "vitest";

import type { UserProfile } from "~~/shared/types/profile.js";

import { AVATAR_MAX_BYTES } from "~~/shared/constants/avatars.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import png from "~~/tests/helpers/files/__png.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

vi.mock("#imports", async () => ({
  logger: vi.fn(),
  withDbRetry: (run: () => Promise<unknown>) => run(),
  isPostgreSQLError: (
    await import("~~/server/utils/typeGuards/isPostgreSQLError.js")
  ).default,
}));

const register = () =>
  UsersHelper.register({
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  });
const { avatar: _avatar, ...fields } = UserProfilesHelper.createBaseData();
function form(bytes = png(), extra: Record<string, unknown> = {}) {
  const body = new FormData();
  body.append(
    "profile",
    JSON.stringify({
      ...fields,
      avatarAction: "replace",
      ...extra,
    }),
  );
  body.append(
    "avatar",
    new File(
      [
        new Uint8Array(bytes),
      ],
      "avatar.png",
      {
        type: "image/png",
      },
    ),
  );
  return body;
}
const patch = (Cookie: string, body: FormData | object) =>
  ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
    method: "PATCH",
    headers: {
      Cookie,
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
const content = (id: string, Cookie?: string, method = "GET") =>
  ApiHelper.fetch(USERS_ENDPOINTS.ME.AVATAR_CONTENT(id), {
    method,
    headers: Cookie
      ? {
          Cookie,
        }
      : {},
  });

describe("owned avatar endpoints", () => {
  describe("avatar", () => {
    it("returns stable empty metadata and publishes exact PNG bytes with private GET/HEAD headers", async () => {
      const owner = await register();
      const empty = await ApiHelper.fetch(USERS_ENDPOINTS.ME.AVATAR, {
        headers: {
          Cookie: owner.Cookie,
        },
      });
      expect(await empty.json()).toEqual({
        avatar: null,
      });
      const saved = await patch(owner.Cookie, form());
      expect(saved.status).toBe(200);
      const profile: UserProfile = await saved.json();
      expect(profile.avatar).toMatchObject({
        width: 8,
        height: 8,
        size: png().length,
      });
      if (!profile.avatar) {
        throw new Error("Saved avatar missing");
      }
      const response = await content(profile.avatar.id, owner.Cookie);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("image/png");
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(Buffer.from(await response.arrayBuffer())).toEqual(png());
      const head = await content(profile.avatar.id, owner.Cookie, "HEAD");
      expect(head.status).toBe(200);
      expect(head.headers.get("content-length")).toBe(String(png().length));
      expect((await head.arrayBuffer()).byteLength).toBe(0);
      expect(
        (await content(profile.avatar.id, owner.Cookie, "POST")).status,
      ).toBe(405);
      expect((await UserProfilesHelper.get(owner.Cookie)).avatar).toEqual(
        profile.avatar,
      );
    });
    it("preserves bytes on legacy keep, rejects stale versions and explicitly removes the photo", async () => {
      const owner = await register();
      const first: UserProfile = await (
        await patch(owner.Cookie, form())
      ).json();
      if (!first.avatar) {
        throw new Error("Avatar missing");
      }
      const kept: UserProfile = await (
        await patch(owner.Cookie, {
          ...fields,
          fullname: "Kept",
        })
      ).json();
      expect(kept.avatar).toEqual(first.avatar);
      const second: UserProfile = await (
        await patch(owner.Cookie, form(png(9)))
      ).json();
      expect(second.avatar?.id).not.toBe(first.avatar.id);
      expect((await content(first.avatar.id, owner.Cookie)).status).toBe(404);
      const removed = await patch(owner.Cookie, {
        ...fields,
        avatarAction: "remove",
      });
      expect(removed.status).toBe(200);
      expect((await removed.json()).avatar).toBeNull();
      expect((await UserProfilesHelper.get(owner.Cookie)).avatar).toBeNull();
    });
    it("rejects malformed, non-square and oversized prepared photos without altering the saved profile", async () => {
      const owner = await register();
      const saved: UserProfile = await (
        await patch(owner.Cookie, form())
      ).json();
      await Promise.all(
        [
          Buffer.from("not png"),
          png(8, 9),
          png(1025, 1),
          png(8, 8, 5),
        ].map(async (bytes) => {
          expect(
            (
              await patch(
                owner.Cookie,
                form(bytes, {
                  fullname: "Must not persist",
                }),
              )
            ).status,
          ).toBe(422);
        }),
      );
      const tooLarge = form();
      tooLarge.set(
        "avatar",
        new File(
          [
            new Uint8Array(AVATAR_MAX_BYTES + 1),
          ],
          "large.png",
          {
            type: "image/png",
          },
        ),
      );
      expect((await patch(owner.Cookie, tooLarge)).status).toBe(413);
      const duplicate = form();
      duplicate.append("profile", "{}");
      expect((await patch(owner.Cookie, duplicate)).status).toBe(422);
      expect(await UserProfilesHelper.get(owner.Cookie)).toEqual(saved);
    });
    it("does not lose a photo when a field-only save races a replacement", async () => {
      const owner = await register();
      const responses = await Promise.all([
        patch(owner.Cookie, form()),
        patch(owner.Cookie, {
          ...fields,
          fullname: "Concurrent",
        }),
      ]);
      expect(responses.map((r) => r.status)).toEqual([
        200,
        200,
      ]);
      const saved = await UserProfilesHelper.get(owner.Cookie);
      expect(saved.avatar).not.toBeNull();
      if (!saved.avatar) {
        throw new Error("Avatar missing");
      }
      expect((await content(saved.avatar.id, owner.Cookie)).status).toBe(200);
    });
  });
  describe("auth", () => {
    it("requires a session and never exposes another owner's photo", async () => {
      const owner = await register();
      const other = await register();
      const saved: UserProfile = await (
        await patch(owner.Cookie, form())
      ).json();
      if (!saved.avatar) {
        throw new Error("Avatar missing");
      }
      expect((await content(saved.avatar.id)).status).toBe(401);
      expect((await content(saved.avatar.id, other.Cookie)).status).toBe(404);
      expect((await content(v4(), owner.Cookie)).status).toBe(404);
      expect(
        (await ApiHelper.fetch(USERS_ENDPOINTS.ME.AVATAR, {})).status,
      ).toBe(401);
    });
  });
  describe("other", () => {
    it("collects replaced and account-deleted bytes while retaining a different owner's live photo", {
      tags: [
        "settings",
      ],
    }, async () => {
      const credentials = {
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      };
      const owner = await UsersHelper.register(credentials);
      const other = await register();
      const old: UserProfile = await (await patch(owner.Cookie, form())).json();
      const gone: UserProfile = await (
        await patch(owner.Cookie, form(png(9)))
      ).json();
      const live: UserProfile = await (
        await patch(other.Cookie, form())
      ).json();
      if (!(old.avatar && gone.avatar && live.avatar)) {
        throw new Error("Avatar missing");
      }
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
            method: "DELETE",
            headers: {
              Cookie: owner.Cookie,
            },
            body: JSON.stringify(credentials),
          })
        ).status,
      ).toBe(204);
      expect(
        await UserProfilesHelper.getByUserIdFromDb(owner.user.id),
      ).toBeUndefined();
      const root = resolve("storage/test/files/userAvatars");
      const aged = new Date(Date.now() - 120_000);
      await Promise.all(
        [
          old.avatar,
          gone.avatar,
          live.avatar,
        ].map((avatar) => utimes(resolve(root, avatar.id), aged, aged)),
      );
      expect(await UserProfilesService.cleanupAvatars()).toEqual({
        data: null,
      });
      await Promise.all(
        [
          old.avatar,
          gone.avatar,
        ].map((avatar) =>
          expect(stat(resolve(root, avatar.id))).rejects.toHaveProperty(
            "code",
            "ENOENT",
          ),
        ),
      );
      expect(
        await readFile(resolve(root, live.avatar.id, live.avatar.id)),
      ).toEqual(png());
      expect((await content(live.avatar.id, other.Cookie)).status).toBe(200);
    });
  });
});
