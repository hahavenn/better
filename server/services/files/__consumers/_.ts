import type { FileConsumerAdapter } from "~~/server/types/files.js";

import NotesFileConsumer from "./notes.js";

/**
 * File lifecycle adapters registered by their internal consumer keys.
 *
 * @description
 * This composition root registers the adapters assembled in this folder.
 * Common service methods resolve capabilities through this map; destinations
 * and attachment rules remain inside each feature. Add new consumers here.
 */
const __consumerAdapterMap: ReadonlyMap<string, FileConsumerAdapter> = new Map([
  [
    NotesFileConsumer.key,
    NotesFileConsumer,
  ],
]);
export default __consumerAdapterMap;
