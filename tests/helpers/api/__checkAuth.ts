/**
 * Check whether a response sets the auth session cookie.
 *
 * @param response - Fetch response to inspect.
 * @return Whether the response contains a `nuxt-auth-session` cookie.
 */
export default function (response: Response) {
  return response.headers
    .getSetCookie()
    .some((cookie) => cookie.startsWith("nuxt-auth-session="));
}
