import __create from "./__create.js";
import __createBaseData from "./__createBaseData.js";

/**
 * Create a single workspace with base data
 *
 * @param Cookie auth cookies for authenticated request
 * @param userId id of the workspace owner
 *
 * @returns id of the created workspace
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
