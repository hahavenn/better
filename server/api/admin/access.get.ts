import {
  defineEventHandler,
  defineRouteMeta,
  setResponseHeader,
  setResponseStatus,
} from "#imports";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

defineRouteMeta({
  openAPI: {
    description:
      "Check administrative access against current database group memberships without returning protected content",
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Administrative access permitted; no response body",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      403: {
        description: "None of the current groups permits administrative access",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Database is busy; try again later",
      },
    },
    summary: "Check administrative access",
    tags: [
      "Admin",
    ],
  },
});

export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  setResponseStatus(event, 204);
});
