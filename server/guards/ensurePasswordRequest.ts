import { createError, getHeader, type H3Event, setHeader } from "#imports";

/**
 * Prevent caching and reject cross-site requests to password endpoints.
 *
 * @param event - Authenticated request, with a JSON body unless reading metadata
 * @throws A fixed public error for an unexpected origin or content type
 */
export default function (event: H3Event) {
  setHeader(event, "Cache-Control", "private, no-store");

  if (getHeader(event, "sec-fetch-site") === "cross-site") {
    throw createError({
      status: 403,
      statusText: "Forbidden",
    });
  }

  if (
    event.method !== "GET" &&
    event.method !== "HEAD" &&
    getHeader(event, "content-type")?.split(";")[0]?.trim() !==
      "application/json"
  ) {
    throw createError({
      status: 400,
      statusText: "Invalid vault request",
    });
  }
}
