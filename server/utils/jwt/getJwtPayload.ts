import { createVerifier } from "fast-jwt";

/**
 * Get JWT payload from provided token
 * @param jwt where we need to extract payload
 * 
 * @throws `TokenError` from `fast-jwt` if verification failed. Check with `instanceof` operator
 * @throws `"not_jwt_payload"` error code if payload doesn't pass type guard for jwt's payload
 */
export default function getJwtPayload(jwt: string) {
  let payload = createVerifier({ key: process.env["JWT_SECRET"] })(jwt);

  if(!isJwtPayload(payload)) throw "not_jwt_payload";

  return payload
}