import type { FileConsumerAdapter } from "~~/server/types/files.js";

import { NOTE_FILE_CONSUMER } from "~~/shared/constants/spaces/values/notes/items/files.js";

import NoteFilesRepository from "~~/server/repositories/spaces/values/notes/items/files/index.js";

/**
 * Notes adapter assembled from its feature-owned repository operations.
 *
 * @description
 * This module only wires capabilities; Notes rules remain in the repository.
 * Access checks return repository data/errors to their caller. Reference and
 * publication callbacks run in the caller's transaction and propagate errors
 * for rollback. No HTTP responses are created by this adapter.
 */
const NOTES_FILE_CONSUMER: FileConsumerAdapter = {
  key: NOTE_FILE_CONSUMER,
  getAccessibleUploadIds: NoteFilesRepository.getAccessibleUploadIds,
  hasFileReference: NoteFilesRepository.hasFileReference,
  getReferencedFiles: NoteFilesRepository.getReferencedFiles,
  getReferencedUploads: NoteFilesRepository.getReferencedUploads,
  runFinishTransaction: NoteFilesRepository.runFinishTransaction,
};
export default NOTES_FILE_CONSUMER;
