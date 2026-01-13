import type { JwtPayload } from "~~/shared/types/jwt/payload";

/**
 * Checks if provided `payload` is JWT payload
 * @param payload to check
 */
export default function isJwtPayload(payload: unknown): payload is JwtPayload {
  const p = payload as any;

  return [
    "sub" in p && typeof p.sub === "string",
    "iat" in p && typeof p.iat === "number",
    "exp" in p && typeof p.exp === "number",
  ].every((condition) => condition === true);
}
