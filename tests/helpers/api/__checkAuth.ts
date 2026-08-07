/**
 * Check for auth session.
 * If `nuxt-session` cookies exist - user authorized
 *
 * @param response - `FetchResponse` from `ofetch`
 */
export default function (response: Response) {
  return response.headers
    .getSetCookie()
    .some((c) => c.includes("nuxt-session"));
}
