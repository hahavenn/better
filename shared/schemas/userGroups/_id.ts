import z from "zod";

const UserGroupIdSchema = z.uuid({
  error: "Group id must be a UUID v4 string",
  version: "v4",
});
export default UserGroupIdSchema;
