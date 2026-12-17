import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { UsersMeProfileResponse } from "~~/shared/apiResponses/users/me/profile.js";

import {
  AVATAR_FILE_TOO_LARGE,
  AVATAR_MAX_BYTES,
  PROFILE_METADATA_MAX_BYTES,
} from "~~/shared/constants/avatars.js";

import FilesUtils from "~~/server/utils/files/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ProfileValidator from "~~/shared/validators/profile/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Update own profile",
    description:
      "Save all editable fields and an optional prepared avatar atomically. JSON accepts avatarAction keep (the default) or remove; multipart contains one JSON profile field with avatarAction replace and one square PNG avatar up to 1024 pixels and 5 MB. Replace all editable fields of the authenticated owner's profile atomically; no other user ID is accepted. Email, phone and link values accept arbitrary strings; entries with empty or whitespace-only values are discarded. Entry counts and label lengths remain bounded",
    tags: [
      "Profile",
    ],
    requestBody: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: [
              "profile",
              "avatar",
            ],
            properties: {
              profile: {
                type: "string",
                description: "Complete profile JSON with avatarAction replace",
              },
              avatar: {
                type: "string",
                format: "binary",
                description:
                  "Prepared square static PNG, at most 1024 pixels and 5,000,000 bytes",
              },
            },
          },
        },
        "application/json": {
          example: {
            avatarAction: "keep",
            about: null,
            birthDate: null,
            emails: [],
            fullname: null,
            gender: null,
            links: [],
            phones: [],
          },
        },
      },
    },
    responses: {
      200: {
        description:
          "Complete saved profile, including explicit nulls and lists",
        content: {
          "application/json": {
            example: {
              about: null,
              avatar: null,
              birthDate: null,
              emails: [],
              fullname: null,
              gender: null,
              links: [],
              phones: [],
            },
          },
        },
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      413: {
        description: "Prepared avatar or metadata exceeds the request limit",
      },
      415: {
        description: "Expected JSON or multipart/form-data",
      },
      422: {
        description:
          "Invalid or incomplete profile; unknown fields are rejected",
      },
      507: {
        description:
          "File quota, disk reserve, unavailable capacity inspection or database disk exhaustion; automatic retries are disabled",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Database is busy; retry later",
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersMeProfileResponse> {
    const userId = await ensureAuth(event);
    let body: unknown;
    try {
      body = await FilesUtils.readFormBody(
        event,
        AVATAR_MAX_BYTES + PROFILE_METADATA_MAX_BYTES,
        PROFILE_METADATA_MAX_BYTES,
      );
    } catch (error) {
      if (!CustomError.check(error)) {
        throw error;
      }
      let status: number;
      switch (error.code) {
        case CustomError.codes.TOO_LARGE: {
          status = 413;
          break;
        }
        case CustomError.codes.UNSUPPORTED: {
          status = 415;
          break;
        }
        default: {
          status = 422;
          break;
        }
      }
      throw createError({
        status,
        statusText: error.message,
      });
    }
    const validation = ProfileValidator.request(body);
    if (!validation.data) {
      throw createError({
        status: validation.error === AVATAR_FILE_TOO_LARGE ? 413 : 422,
        statusText: "Invalid profile",
      });
    }
    const result = await UserProfilesService.saveProfile(
      userId,
      validation.data.profile,
      validation.data.avatar,
    );
    if (result.error) {
      let status: number;
      switch (result.error.code) {
        case CustomError.codes.TOO_LARGE: {
          status = 413;
          break;
        }
        case CustomError.codes.INVALID: {
          status = 422;
          break;
        }
        case CustomError.codes.STORAGE: {
          status = 507;
          break;
        }
        case CustomError.codes.RETRY: {
          status = 503;
          break;
        }
        default: {
          status = 500;
          break;
        }
      }
      throw createError({
        status,
        statusText: result.error.message,
      });
    }
    return result.data;
  },
});
