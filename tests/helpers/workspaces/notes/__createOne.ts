import __create from "../__create.js";
import __createBaseData from "./__createBaseData.js";

/**
 * Create one Notes workspace with default data.
 *
 * @param Cookie - Authentication cookies
 * @param userId - Workspace owner id
 * @return Created workspace id
 */
export default async function (Cookie: string, userId: string) {
  const { data } = await __create(
    [
      __createBaseData(userId),
    ],
    Cookie,
  );

  const workspaceId = data.success[0]?.id;
  if (!workspaceId) {
    throw new Error("Workspace not created");
  }

  return workspaceId;
}
