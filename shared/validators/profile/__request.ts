import type { UserProfileRequest } from "~~/shared/types/profile.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import {
  AVATAR_FILE_TOO_LARGE,
  AVATAR_MAX_BYTES,
  PROFILE_METADATA_MAX_BYTES,
} from "~~/shared/constants/avatars.js";

import UserProfileUpdateSchema from "~~/shared/schemas/users/profile/update.js";

/**
 * Validate a complete profile and its optional prepared avatar upload.
 *
 * @param body - Bounded JSON or multipart transport body.
 * @return Normalized fields and exactly one file for replacement, or an error.
 */
export default function (body: unknown): ValidatorResult<UserProfileRequest> {
  let profile: unknown = body;
  let avatar: File | null = null;
  if (body instanceof FormData) {
    const fields = body.getAll("profile");
    if (
      fields.length !== 1 ||
      typeof fields[0] !== "string" ||
      new TextEncoder().encode(fields[0]).byteLength >
        PROFILE_METADATA_MAX_BYTES
    ) {
      return {
        error: "Expected one bounded JSON profile field",
      };
    }
    for (const [name, value] of body) {
      if (name === "avatar" && typeof value !== "string" && !avatar) {
        avatar = value;
      } else if (name !== "profile") {
        return {
          error: "Unexpected multipart field",
        };
      }
    }
    try {
      profile = JSON.parse(fields[0]);
    } catch {
      return {
        error: "Invalid profile JSON",
      };
    }
  }
  const result = UserProfileUpdateSchema.safeParse(profile);
  if (
    !result.success ||
    (result.data.avatarAction === "replace") !== Boolean(avatar)
  ) {
    return {
      error: "Invalid profile or avatar action",
    };
  }
  if (avatar && avatar.size > AVATAR_MAX_BYTES) {
    return {
      error: AVATAR_FILE_TOO_LARGE,
    };
  }
  if (avatar && (avatar.type !== "image/png" || avatar.size === 0)) {
    return {
      error: "Invalid prepared avatar",
    };
  }
  return {
    data: {
      profile: result.data,
      avatar,
    },
  };
}
