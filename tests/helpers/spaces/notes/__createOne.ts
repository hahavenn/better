import __create from "../__create.js";
import __createBaseData from "./__createBaseData.js";

/**
 * Create one Notes space with default data.
 *
 * @param Cookie - Authentication cookies
 * @param userId - Space owner id
 * @return Created space id
 */
export default async function (Cookie: string, userId: string) {
  const { data } = await __create(
    [
      __createBaseData(userId),
    ],
    Cookie,
  );

  const spaceId = data.success[0]?.id;
  if (!spaceId) {
    throw new Error("Space not created");
  }

  return spaceId;
}
