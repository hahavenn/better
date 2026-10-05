import type z from "zod";
import { type ComputedRef, computed } from "#imports";

import type WorkspacesNotesFullSchema from "~~/shared/schemas/workspaces/__fullMap/notes.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

type NotesFullWorkspace = z.output<typeof WorkspacesNotesFullSchema>;

/**
 * Resolve the full active `notes` workspace
 *
 * @description
 * Selector over the active workspace: holds no state of its own, returns the
 * full `notes` workspace (notes with their values and settings) when it is
 * loaded; `null` while the full data is not loaded yet (the active workspace
 * is still the base one) or when the active workspace is not of the `notes`
 * type
 *
 * @return `notesFullWorkspace` - Full active `notes` workspace, or `null`
 */
export default function (): ComputedRef<NotesFullWorkspace | null> {
  const activeWorkspace = useActiveWorkspace();

  const notesFullWorkspace = computed(() => {
    const workspace = activeWorkspace.value;
    return workspace?.type === WORKSPACE_TYPES.NOTES && "values" in workspace
      ? workspace
      : null;
  });

  return notesFullWorkspace;
}
