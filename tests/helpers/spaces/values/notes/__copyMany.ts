import type { NotesCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/copyMany.js";
import type { NoteDataToCopyMany } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy selected notes or every note to another space.
 *
 * @param spaceId - Source space id
 * @param toCopy - Selected-copy data, or target-only data for copy-all
 * @param Cookie - Auth cookies for the request
 * @return Response status with created copies on success
 */
export default async function (
  spaceId: string,
  toCopy:
    | NoteDataToCopyMany
    | {
        noteIds: null;
        targetSpaceId: string;
      },
  Cookie: string,
) {
  const isCopyAll = toCopy.noteIds === null;
  const response = await ApiHelper.fetch(
    isCopyAll
      ? NOTES_ENDPOINTS.COPY_ALL(spaceId)
      : NOTES_ENDPOINTS.COPY_MANY(spaceId),
    {
      body: JSON.stringify(
        isCopyAll
          ? {
              targetSpaceId: toCopy.targetSpaceId,
            }
          : toCopy,
      ),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesCopyManyResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
