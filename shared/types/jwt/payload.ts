/**
 * JWT payload
 *
 * @see https://en.wikipedia.org/wiki/JSON_Web_Token#Standard_fields
 */
export type JwtPayload = {
  /**
   * Id of user, that owns JWT
   */
  sub: string;
  /**
   * The time at which the JWT was issued
   */
  iat: number;
  /**
   * Expiration date of JWT
   */
  exp: number;
};