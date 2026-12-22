import type { NotesMoveManyResponse } from "~~/shared/apiResponses/spaces/values/notes/moveMany.js";
import type { NoteDataToMoveMany } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Move selected notes, or every note with `noteIds: null`. */
export default async function (
  spaceId: string,
  data: Omit<NoteDataToMoveMany, "noteIds"> & {
    noteIds: NoteDataToMoveMany["noteIds"] | null;
  },
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    data.noteIds === null
      ? NOTES_ENDPOINTS.MOVE_ALL(spaceId)
      : NOTES_ENDPOINTS.MOVE_MANY(spaceId),
    {
      body: JSON.stringify(
        data.noteIds === null
          ? {
              targetSpaceId: data.targetSpaceId,
            }
          : data,
      ),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );
  const body: NotesMoveManyResponse | null = response.ok
    ? await response.json()
    : null;
  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
