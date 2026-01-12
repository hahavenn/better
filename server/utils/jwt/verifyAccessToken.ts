import { createVerifier, TokenError } from "fast-jwt";

import type { User } from "~~/shared/types/user";

import COOKIE from "../../../shared/constants/cookie";

import isJWTPayload from "./isPayload";

/**
 * Verify access jwt.
 *
 * @description
 * Verify access token with comparing provided userId param and payload userId.
 * This verifier also sets response status code with describing message.
 *
 * @param event variable in `defineEventHandler`
 * @param userId to compare with userId in token payload object
 * @returns additional message if validation failed
 *
 * @example
 * ```typescript
 * export default defineEventHandler({
 *   async handler(event) {
 *     const verified = verifyAccessJWT(
 *       event,
 *       userId
 *     );
 *
 *     if(!verified.ok) return { message: verified.message }
 *
 *     // other code if verification complete and passed
 *   }
 * })
 * ```
 */
export default function verifyAccessToken (event: any, userId: User["id"]) {
  const accessToken = getCookie(event, COOKIE.ACCESS_JWT);
  if (accessToken === undefined) {
    setResponseStatus(event, 401);
    return { ok: false, message: "Unauthorized" } as const;
  }

  const verify = createVerifier({ key: process.env["JWT_SECRET"] });

  let payload: unknown = null;
  try {
    payload = verify(accessToken);
  } catch (error) {
    if (error instanceof TokenError) {
      setResponseStatus(event, 401);
      return { ok: false, message: "Unauthorized" } as const;
    } else {
      logger(error);
      setResponseStatus(event, 500);
      return { ok: false, message: "Fatal" } as const;
    }
  }
  if (!isJWTPayload(payload)) {
    setResponseStatus(event, 400);
    return { ok: false, message: "Invalid token payload" } as const;
  }

  if (payload.sub !== userId) {
    setResponseStatus(event, 401);
    return { ok: false, message: "Unauthorized" } as const;
  }

  return {
    ok: true,
    message: "Authorized",
  } as const;
}
