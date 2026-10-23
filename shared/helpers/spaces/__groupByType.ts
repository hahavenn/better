import type {
  SpaceDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

/**
 * Group provided array of spaces by types
 *
 * @param spaces spaces to group
 *
 * @returns object with keys, that equal unique space's types. Every property is array of spaces with similar type
 */
export default function (spaces: SpaceDataToCreate[]) {
  const grouped: Partial<Record<SpaceType, typeof spaces>> = {};

  for (const w of spaces) {
    if (w.type in grouped) {
      grouped[w.type]?.push(w);
    } else {
      grouped[w.type] = [
        w,
      ];
    }
  }

  return grouped;
}
