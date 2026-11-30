import type { z } from "zod";

import type AudioDraftSchema from "~~/shared/schemas/spaces/values/notes/recordings/audioDraft.js";

/**
 * Persisted checkpoint metadata validated before local audio restoration.
 *
 * @description
 * Field meanings and format version belong to AudioDraftSchema. PCM bytes
 * are stored separately and are not part of this serialized metadata.
 */
export type AudioDraftMetadata = z.output<typeof AudioDraftSchema>;
