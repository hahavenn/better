import z from "zod";

import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

import createPasswordBytesSchema from "./__bytes.js";

/**
 * Accept only the supported wrapping profile and fixed binary field sizes.
 */
const PasswordKeyEnvelopeSchema = z.strictObject({
  v: z.literal(1),
  salt: createPasswordBytesSchema(16),
  iv: createPasswordBytesSchema(12),
  wrapped: createPasswordBytesSchema(48),
  profile: z.strictObject({
    algorithm: z.literal(ARGON_PROFILE.algorithm),
    version: z.literal(ARGON_PROFILE.version),
    memorySize: z.literal(ARGON_PROFILE.memorySize),
    iterations: z.literal(3),
    parallelism: z.literal(4),
    hashLength: z.literal(32),
  }),
});

export default PasswordKeyEnvelopeSchema;
