import type { NotesMoveManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/moveMany.js";
import type { NoteDataToMoveMany } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Move selected notes, or every note with `noteIds: null`. */
export default async function (
  workspaceId: string,
  data: Omit<NoteDataToMoveMany, "noteIds"> & {
    noteIds: NoteDataToMoveMany["noteIds"] | null;
  },
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    data.noteIds === null
      ? NOTES_ENDPOINTS.MOVE_ALL(workspaceId)
      : NOTES_ENDPOINTS.MOVE_MANY(workspaceId),
    {
      body: JSON.stringify(
        data.noteIds === null
          ? {
              targetWorkspaceId: data.targetWorkspaceId,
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
    statusText: response.statusText,
  };
}
