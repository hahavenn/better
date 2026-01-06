import useCustomFetch from "../../../app/hooks/useCustomFetch";

/**
 * Send request to reset all databases for correct testing process
 */
export default async function resetDb() {
  await useCustomFetch({
    url: "/api/dev/db/reset",
    baseUrl: "http://localhost:3000",
  });
}
