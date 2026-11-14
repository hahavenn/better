import z from "zod";

const FileFingerprintSchema = z.strictObject({
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
});
export default FileFingerprintSchema;
