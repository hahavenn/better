import z from "zod";

/**
 * Validate the Base64 length and padding for a fixed byte count.
 *
 * @param size - Expected number of decoded bytes
 * @return Schema for the encoded value
 */
const createPasswordBytesSchema = (size: number) =>
  z
    .base64()
    .length(4 * Math.ceil(size / 3))
    .refine(
      (s) =>
        s.endsWith("=".repeat((3 - (size % 3)) % 3)) &&
        !s.endsWith("=".repeat(((3 - (size % 3)) % 3) + 1)),
    );

export default createPasswordBytesSchema;
