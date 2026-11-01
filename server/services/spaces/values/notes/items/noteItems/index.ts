import __copy from "./__copy.js";
import __copyMany from "./__copyMany.js";
import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __deleteMany from "./__deleteMany.js";
import __duplicate from "./__duplicate.js";
import __duplicateMany from "./__duplicateMany.js";
import __getById from "./__getById.js";
import __getByNoteId from "./__getByNoteId.js";
import __move from "./__move.js";
import __moveMany from "./__moveMany.js";
import __prepareToCreate from "./__prepareToCreate.js";
import __updateById from "./__updateById.js";

const NoteItemsService = {
  copy: __copy,
  copyMany: __copyMany,
  create: __create,
  deleteById: __deleteById,
  deleteMany: __deleteMany,
  duplicate: __duplicate,
  duplicateMany: __duplicateMany,
  getById: __getById,
  getByNoteId: __getByNoteId,
  move: __move,
  moveMany: __moveMany,
  prepareToCreate: __prepareToCreate,
  updateById: __updateById,
};
export default NoteItemsService;
