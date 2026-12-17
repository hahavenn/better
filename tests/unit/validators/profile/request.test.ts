/**
 * Profile write transport and avatar commands.
 *
 * @module-tag profile
 */
import { describe, expect, it } from "vitest";

import {
  AVATAR_FILE_TOO_LARGE,
  AVATAR_MAX_BYTES,
  PROFILE_METADATA_MAX_BYTES,
} from "~~/shared/constants/avatars.js";
import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";

import ProfileValidator from "~~/shared/validators/profile/index.js";

const { avatar: _avatar, ...fields } = DEFAULT_PROFILE;
function form(
  action: string,
  file: File | null = new File(
    [
      "png",
    ],
    "avatar.png",
    {
      type: "image/png",
    },
  ),
) {
  const result = new FormData();
  result.append(
    "profile",
    JSON.stringify({
      ...fields,
      avatarAction: action,
    }),
  );
  if (file) {
    result.append("avatar", file);
  }
  return result;
}

describe("profile request", () => {
  it("defaults legacy JSON updates to keep and forbids read-only metadata", () => {
    expect(ProfileValidator.request(fields)).toEqual({
      data: {
        profile: {
          ...fields,
          avatarAction: "keep",
        },
        avatar: null,
      },
    });
    expect(ProfileValidator.request(DEFAULT_PROFILE)).toHaveProperty("error");
    expect(
      ProfileValidator.request({
        ...fields,
        avatarAction: "remove",
      }),
    ).toHaveProperty("data.avatar", null);
  });
  it("accepts exactly one prepared PNG only with replace", () => {
    expect(ProfileValidator.request(form("replace"))).toHaveProperty(
      "data.profile.avatarAction",
      "replace",
    );
    for (const body of [
      form("keep"),
      form("remove"),
      form("replace", null),
      {
        ...fields,
        avatarAction: "replace",
      },
    ]) {
      expect(ProfileValidator.request(body)).toHaveProperty("error");
    }
  });
  it("rejects duplicate, unknown and malformed multipart fields", () => {
    const duplicateFile = form("replace");
    duplicateFile.append(
      "avatar",
      new File(
        [
          "x",
        ],
        "x.png",
      ),
    );
    const duplicateMetadata = form("replace");
    duplicateMetadata.append("profile", "{}");
    const extra = form("replace");
    extra.append("owner", "other");
    const malformed = new FormData();
    malformed.append("profile", "{");
    const oversized = new FormData();
    oversized.append("profile", " ".repeat(PROFILE_METADATA_MAX_BYTES + 1));
    for (const body of [
      duplicateFile,
      duplicateMetadata,
      extra,
      malformed,
      oversized,
      new FormData(),
    ]) {
      expect(ProfileValidator.request(body)).toHaveProperty("error");
    }
  });
  it("rejects empty, oversized and incorrectly typed prepared files", () => {
    for (const file of [
      new File([], "empty.png", {
        type: "image/png",
      }),
      new File(
        [
          "x",
        ],
        "image.jpg",
        {
          type: "image/jpeg",
        },
      ),
    ]) {
      expect(ProfileValidator.request(form("replace", file))).toHaveProperty(
        "error",
      );
    }
    expect(
      ProfileValidator.request(
        form(
          "replace",
          new File(
            [
              new Uint8Array(AVATAR_MAX_BYTES + 1),
            ],
            "large.png",
            {
              type: "image/png",
            },
          ),
        ),
      ),
    ).toEqual({
      error: AVATAR_FILE_TOO_LARGE,
    });
  });
});
