import DevAssignAdminSchema from "~~/shared/schemas/dev/users/admin.js";
/**
 * Validate exactly one existing-account selector for development tooling.
 *
 * @param data - Untrusted request body
 * @return Parsed username or account UUID, or validation issues
 */
export default function (data: unknown) {
  return DevAssignAdminSchema.safeParse(data);
}
