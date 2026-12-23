import type { PasswordCommand } from "~~/shared/types/spaces/values/passwords/index.js";

import PasswordCommandSchemaMap from "~~/shared/schemas/spaces/values/passwords/commandMap.js";
import PasswordCreationToResolveSchema from "~~/shared/schemas/spaces/values/passwords/toResolveCreation.js";

/**
 * Parse a command without exposing validation inputs on failure.
 *
 * @param action - Operation chosen by the route
 * @param body - Untrusted request body
 * @return Matching discriminated command or null
 */
export function validateCommand(
  action: PasswordCommand["action"],
  body: unknown,
): PasswordCommand | null {
  const result = PasswordCommandSchemaMap[action].safeParse(body);
  return result.success
    ? ({
        action,
        body: result.data,
      } as PasswordCommand)
    : null;
}

/**
 * Validate a vault creation lookup.
 *
 * @param input - Untrusted lookup body
 * @return Parsed context or undefined
 */
export function validateContext(input: unknown) {
  return PasswordCreationToResolveSchema.safeParse(input).data;
}
