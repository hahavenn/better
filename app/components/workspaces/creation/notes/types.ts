import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";

export type NotesCreationPostAction = {
  action: "moveNote";
  noteId: NoteBase["id"];
  sourceWorkspaceId: WorkspaceBase["id"];
};
