import __getAccessibleUploadIds from "./__getAccessibleUploadIds.js";
import __getReferencedFiles from "./__getReferencedFiles.js";
import __getReferencedUploads from "./__getReferencedUploads.js";
import __hasFileReference from "./__hasFileReference.js";
import __list from "./__list.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __runFinishTransaction from "./__runFinishTransaction.js";

const NoteFilesRepository = {
  getAccessibleUploadIds: __getAccessibleUploadIds,
  getReferencedFiles: __getReferencedFiles,
  getReferencedUploads: __getReferencedUploads,
  hasFileReference: __hasFileReference,
  list: __list,
  runCreateTransaction: __runCreateTransaction,
  runFinishTransaction: __runFinishTransaction,
};
export default NoteFilesRepository;
