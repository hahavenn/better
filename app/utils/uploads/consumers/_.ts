import type { UploadConsumerAdapter } from "~/types/uploads.js";

import { NOTE_FILE_CONSUMER } from "~~/shared/constants/spaces/values/notes/items/files.js";

import createNotesConsumer from "~/utils/spaces/values/notes/uploads/consumer/index.js";

/**
 * Consumer factories registered for each independent upload-store instance.
 *
 * @description
 * This composition root only wires feature implementations. Queue operations
 * consume their generic capabilities and never interpret concrete targets.
 */
const __uploadConsumerMap: ReadonlyMap<string, () => UploadConsumerAdapter> =
  new Map([
    [
      NOTE_FILE_CONSUMER,
      createNotesConsumer,
    ],
  ]);
export default __uploadConsumerMap;
