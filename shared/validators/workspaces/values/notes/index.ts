import __copyAllQuery from "./__copyAllQuery.js";
import __deleteAllQuery from "./__deleteAllQuery.js";
import __duplicateAllQuery from "./__duplicateAllQuery.js";
import __id from "./__id.js";
import __toCopy from "./__toCopy.js";
import __toCopyMany from "./__toCopyMany.js";
import __toCreate from "./__toCreate.js";
import __toDelete from "./__toDelete.js";
import __toDuplicate from "./__toDuplicate.js";
import __toMove from "./__toMove.js";
import __toUpdate from "./__toUpdate.js";

const NotesValidator = {
  copyAllQuery: __copyAllQuery,
  deleteAllQuery: __deleteAllQuery,
  duplicateAllQuery: __duplicateAllQuery,
  id: __id,
  toCopy: __toCopy,
  toCopyMany: __toCopyMany,
  toCreate: __toCreate,
  toDelete: __toDelete,
  toDuplicate: __toDuplicate,
  toMove: __toMove,
  toUpdate: __toUpdate,
};
export default NotesValidator;
