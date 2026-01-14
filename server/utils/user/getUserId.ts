import COOKIE from "~~/shared/constants/cookie";
import type { JwtPayload } from "~~/shared/types/jwt/payload";
import type { User } from "~~/shared/types/user";

/**
 * Get authorized user id from accessToken from `event` object
 * @param event object from handler to pass
 * @returns `userId` if accessToken valid (=== authorized) otherwise `null`
 */
export default function getUserId(event: any): (User["id"] | null) {
  const accessToken = getCookie(event, COOKIE.ACCESS_JWT);
  if(accessToken === undefined) return null;

  let payload: JwtPayload;

  try {
    payload = getJwtPayload(accessToken);
  } catch (error) {
    return null;
  }

  return payload.sub;
}