import __deleteAllQuery from "./__deleteAllQuery.js";
import __id from "./__id.js";
import __toCopy from "./__toCopy.js";
import __toCreate from "./__toCreate.js";
import __toDelete from "./__toDelete.js";
import __toMove from "./__toMove.js";
import __toUpdate from "./__toUpdate.js";

const NotesValidator = {
  deleteAllQuery: __deleteAllQuery,
  id: __id,
  toCopy: __toCopy,
  toCreate: __toCreate,
  toDelete: __toDelete,
  toMove: __toMove,
  toUpdate: __toUpdate,
};
export default NotesValidator;
