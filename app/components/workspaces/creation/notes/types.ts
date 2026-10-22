import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

export type NotesCreationPostAction =
  | {
      action: "moveNote";
      noteId: NoteBase["id"];
      sourceWorkspaceId: WorkspaceBase["id"];
    }
  | {
      action: "moveNotes";
      noteIds: NoteBase["id"][];
      sourceWorkspaceId: WorkspaceBase["id"];
    }
  | {
      action: "moveNoteValue";
      noteId: NoteBase["id"];
      noteValueId: NoteValueBase["id"];
      sourceWorkspaceId: WorkspaceBase["id"];
    };
