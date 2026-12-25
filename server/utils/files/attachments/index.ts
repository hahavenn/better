import __collect from "./__collect.js";
import __open from "./__open.js";
import __publish from "./__publish.js";
import __remove from "./__removeDirectory.js";

/**
 * Manage private originals under server-owned namespaces and parent UUIDs.
 */
const AttachmentStorage = {
  collect: __collect,
  open: __open,
  publish: __publish,
  remove: __remove,
};
export default AttachmentStorage;
