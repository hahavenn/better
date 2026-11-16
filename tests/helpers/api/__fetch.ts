import process from "node:process";

export default function (
  url: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
) {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData || headers.has("Content-Type"))) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(
    `${process.env["SERVER_BASE_URL"] ?? "http://localhost:3002"}${url}`,
    {
      ...init,
      headers,
    },
  );
}
