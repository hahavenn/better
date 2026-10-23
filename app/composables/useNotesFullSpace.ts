import type z from "zod";
import { type ComputedRef, computed } from "#imports";

import type SpacesNotesFullSchema from "~~/shared/schemas/spaces/__fullMap/notes.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import useActiveSpace from "~/composables/useActiveSpace";

type NotesFullSpace = z.output<typeof SpacesNotesFullSchema>;

/**
 * Resolve the full active `notes` space
 *
 * @description
 * Selector over the active space: holds no state of its own, returns the
 * full `notes` space (notes with their values and settings) when it is
 * loaded; `null` while the full data is not loaded yet (the active space
 * is still the base one) or when the active space is not of the `notes`
 * type
 *
 * @return `notesFullSpace` - Full active `notes` space, or `null`
 */
export default function (): ComputedRef<NotesFullSpace | null> {
  const activeSpace = useActiveSpace();

  const notesFullSpace = computed(() => {
    const space = activeSpace.value;
    return space?.type === SPACE_TYPES.NOTES && "values" in space
      ? space
      : null;
  });

  return notesFullSpace;
}
