import z from "zod";

const PasswordTimestampSchema = z.iso.datetime({
  precision: 3,
});

export default PasswordTimestampSchema;
