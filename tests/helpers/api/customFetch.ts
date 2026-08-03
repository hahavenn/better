import process from "node:process";

const customFetch = (
  url: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
) =>
  fetch(`${process.env["SERVER_BASE_URL"] as string}${url}`, {
    ...init,
    headers: {
      "Content-type": "application/json",
      ...init?.headers,
    },
  });
export default customFetch;
