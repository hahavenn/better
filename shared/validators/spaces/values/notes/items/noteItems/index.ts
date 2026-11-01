import __id from "./__id.js";
import __toCopy from "./__toCopy.js";
import __toCopyMany from "./__toCopyMany.js";
import __toCreate from "./__toCreate.js";
import __toDeleteMany from "./__toDeleteMany.js";
import __toDuplicateMany from "./__toDuplicateMany.js";
import __toMove from "./__toMove.js";
import __toMoveMany from "./__toMoveMany.js";
import __toUpdate from "./__toUpdate.js";

const NoteItemsValidator = {
  id: __id,
  toCopy: __toCopy,
  toCopyMany: __toCopyMany,
  toCreate: __toCreate,
  toDeleteMany: __toDeleteMany,
  toDuplicateMany: __toDuplicateMany,
  toMove: __toMove,
  toMoveMany: __toMoveMany,
  toUpdate: __toUpdate,
};
export default NoteItemsValidator;
