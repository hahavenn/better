import type { ErrorResponse } from "~~/shared/types/api_response/error";

/**
 * Used if route need to be auth-protected
 * 
 * @param event handler object, where userId will be extracted from accessToken
 * @returns userId if user authorized
 * 
 * @throws http code 401 + "Unauthorized" - if unauthorized 
 * 
 * @example
 * ```typescript
 * export default defineEventHandler({
 *   async handler(event) {
 *     const userId = await requireAuth(event)
 * 
 *     // if authorized - userId will be set
 *     // otherwise inside requireAuth - response with 401 will be send
 * 
 *     // rest of the code
 *   }
 * })
 * ```
 */
export default async function requireAuth(event: any) {
  const userId = getUserId(event)
  
  if(userId === null) {
    const data: ErrorResponse = {
      message: 'Unauthorized'
    }

    setResponseStatus(event, 401)
    await send(event, JSON.stringify(data), 'application/json')
  }

  return userId
}