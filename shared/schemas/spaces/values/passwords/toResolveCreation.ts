import z from "zod";

import PasswordIdSchema from "./_id.js";

/**
 * Look up an interrupted creation by its original encryption context.
 */
const PasswordCreationToResolveSchema = z.strictObject({
  cryptoContextId: PasswordIdSchema,
});

export default PasswordCreationToResolveSchema;
