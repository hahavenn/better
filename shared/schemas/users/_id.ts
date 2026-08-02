import z from "zod";

const UserIdSchema = z.uuid({
  error: "User's id must be uuid v4 string",
  version: "v4",
});
export default UserIdSchema;
