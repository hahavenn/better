import z from "zod";

const PasswordRevisionSchema = z.int().positive();

export default PasswordRevisionSchema;
