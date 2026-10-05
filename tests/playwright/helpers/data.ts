import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import NotesHelper from "~~/tests/helpers/workspaces/values/notes/index.js";
import NotesValuesHelper from "~~/tests/helpers/workspaces/values/notes/values/notesValues/index.js";

type User = {
  id: string;
};

/**
 * Create a deterministic notes workspace through the existing API helpers.
 *
 * @param Cookie - Authenticated session cookie
 * @param user - Workspace owner
 * @param name - Stable visible workspace name
 * @param settings - Optional notes settings overrides
 * @return Created workspace id
 */
export async function createWorkspace(
  Cookie: string,
  user: User,
  name: string,
  settings?: {
    defaultExpanded?: boolean;
    deleteWithoutConfirm?: boolean;
    progressBar?: boolean;
  },
) {
  const workspace = WorkspacesHelper.createBaseData(user.id, {
    description: `${name} description`,
    name,
    settings: {
      defaultExpanded: settings?.defaultExpanded ?? true,
      deleteWithoutConfirm: settings?.deleteWithoutConfirm ?? false,
      progressBar: settings?.progressBar ?? false,
    },
  });
  const { data } = await WorkspacesHelper.create(
    [
      workspace,
    ],
    Cookie,
  );
  const created = data.success[0];
  if (!created) {
    throw new Error("Workspace not created");
  }

  return created.id;
}

/**
 * Create a deterministic note through the existing API helpers.
 *
 * @param workspaceId - Parent workspace id
 * @param Cookie - Authenticated session cookie
 * @param name - Stable visible note name
 * @param canBeComplete - Whether values are checkable
 * @param afterId - Previous note id in display order
 * @return Created note id
 */
export function createNote(
  workspaceId: string,
  Cookie: string,
  name: string,
  canBeComplete = false,
  afterId: string | null = null,
) {
  return NotesHelper.createOne(workspaceId, Cookie, {
    afterId,
    canBeComplete,
    name,
  });
}

/**
 * Create a deterministic note value through the existing API helpers.
 *
 * @param workspaceId - Parent workspace id
 * @param noteId - Parent note id
 * @param Cookie - Authenticated session cookie
 * @param value - Stable visible value text
 * @param complete - Completion state
 * @return Created note value id
 */
export function createNoteValue(
  workspaceId: string,
  noteId: string,
  Cookie: string,
  value: string,
  complete = false,
) {
  return NotesValuesHelper.createOne(workspaceId, noteId, Cookie, {
    complete,
    type: "text",
    value,
  });
}
