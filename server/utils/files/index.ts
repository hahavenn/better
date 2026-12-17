import __filesContext from "./__filesContext.js";
import __fingerprint from "./__fingerprint.js";
import __pngMetadata from "./__pngMetadata.js";
import __readFormBody from "./__readFormBody.js";

/**
 * Shared server file inspection and request-reading utilities.
 *
 * @description
 * Expose common operations and the private root without initializing transfer
 * storage. Storage implementations import the configuration context directly.
 */
const FilesUtils = {
  directory: __filesContext.directory,
  fingerprint: __fingerprint,
  pngMetadata: __pngMetadata,
  readFormBody: __readFormBody,
};
export default FilesUtils;
