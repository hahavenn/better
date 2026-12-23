import z from "zod";

import PasswordIdSchema from "./_id.js";
import PasswordKeyBytesSchema from "./_keyBytes.js";
import PasswordKeyEnvelopeSchema from "./keyEnvelope.js";

/**
 * Require a client envelope and fingerprint only for master protection.
 */
const PasswordVaultInitialProtectionSchema = z.discriminatedUnion("mode", [
  z.strictObject({
    cryptoContextId: PasswordIdSchema,
    mode: z.literal("master"),
    envelope: PasswordKeyEnvelopeSchema,
    fingerprint: PasswordKeyBytesSchema,
  }),
  z.strictObject({
    cryptoContextId: PasswordIdSchema,
    mode: z.literal("server"),
    envelope: z.null(),
    fingerprint: z.null(),
  }),
]);

export default PasswordVaultInitialProtectionSchema;
