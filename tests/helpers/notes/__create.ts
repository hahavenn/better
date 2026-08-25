import type { NoteDataToCreate } from "~~/shared/types/notes.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/notes.js";

import ApiHelper from "../api/index.js";
import __getByWorkspaceId from "./__getByWorkspaceId.js";

/**
 * Create a single note in the given workspace
 *
 * If `noteData.name` is not provided, a unique name is generated via `ApiHelper.generate()`.
 * After creation, the note is fetched from the database by `name` + `workspaceId`.
 *
 * @param workspaceId id of workspace to create note in
 * @param noteData note data to create (name defaults to a generated unique string)
 * @param Cookie auth cookies for authenticated request
 *
 * @returns `{ status, statusText, data }` where `data` is the created note from the database
 */
export default async function (
  workspaceId: Parameters<typeof NOTES_ENDPOINTS.CREATE>[0],
  noteData: Partial<Omit<NoteDataToCreate, "workspaceId">> & {
    workspaceId: NoteDataToCreate["workspaceId"];
  },
  Cookie: string,
) {
  const data: NoteDataToCreate = {
    afterId: null,
    id: null,
    name: ApiHelper.generate(),
    values: [],
    ...noteData,
    workspaceId,
  };

  const response = await ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(workspaceId), {
    body: JSON.stringify([
      data,
    ]),
    headers: {
      Cookie,
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const notesDb = await __getByWorkspaceId(workspaceId);
  const noteFromDb = notesDb.find((n) => n.name === data.name);
  if (!noteFromDb) {
    throw new Error("Note not found in database after creation");
  }

  return {
    data: noteFromDb,
    status: response.status,
    statusText: response.statusText,
  };
}
