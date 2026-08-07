import process from "node:process";

export default (
  url: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
) =>
  fetch(`${process.env["SERVER_BASE_URL"] ?? "http://localhost:3000"}${url}`, {
    ...init,
    headers: {
      "Content-type": "application/json",
      ...init?.headers,
    },
  });
