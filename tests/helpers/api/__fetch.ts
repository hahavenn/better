import process from "node:process";

/**
 * Send a request to the dedicated test application.
 *
 * @param url - Endpoint path.
 * @param init - Request options.
 * @return Original response with the server error reason, or null on success.
 */
export default async function (
  url: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
) {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData || headers.has("Content-Type"))) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(
    `${process.env["SERVER_BASE_URL"] ?? "https://localhost:3002"}${url}`,
    {
      ...init,
      headers,
    },
  );

  // HTTP/2 has no reason phrase. Preserve the original body for assertions.
  let statusMessage: string | null = null;
  if (
    !response.ok &&
    response.body !== null &&
    response.headers.get("content-type")?.includes("application/json")
  ) {
    const body: unknown = await response.clone().json();
    if (
      body &&
      typeof body === "object" &&
      "statusMessage" in body &&
      typeof body.statusMessage === "string"
    ) {
      statusMessage = body.statusMessage;
    }
  }

  return Object.assign(response, {
    statusMessage,
  });
}
