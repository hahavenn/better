import COOKIE from "~~/shared/constants/cookie";
import type { JwtPayload } from "~~/shared/types/jwt/payload";
import type { User } from "~~/shared/types/user";

/**
 * Get user id from accessToken from cookies
 * 
 * @description
 * Must be used only in `server/` or in `app/plugins/*.server.ts files`.
 * Reason - working with JWT's requires nodejs libraries (which shouldn't be in browser)
 * 
 * @returns `userId` if authorized (accessToken token verified) otherwise `null`
 */
export default function getUserIdFromAccessToken(): (User["id"] | null) {
  const accessToken = useCookie(COOKIE.ACCESS_JWT);
  if(typeof accessToken.value !== "string") return null;
  
  let payload: JwtPayload;
  try {
    payload = getJwtPayload(accessToken.value);
  } catch (error) {
    return null;
  }

  return payload.sub
}