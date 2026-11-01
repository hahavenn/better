import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __deleteMany from "./__deleteMany.js";
import __getById from "./__getById.js";
import __getByNoteId from "./__getByNoteId.js";
import __move from "./__move.js";
import __moveMany from "./__moveMany.js";
import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js";
import __runMoveManyTransaction from "./__runMoveManyTransaction.js";
import __runMoveTransaction from "./__runMoveTransaction.js";
import __runResetCompleteByNoteIdsTransaction from "./__runResetCompleteByNoteIdsTransaction.js";
import __updateById from "./__updateById.js";

const NoteItemsRepository = {
  create: __create,
  deleteById: __deleteById,
  deleteMany: __deleteMany,
  getById: __getById,
  getByNoteId: __getByNoteId,
  move: __move,
  moveMany: __moveMany,
  runCreateMultipleTransaction: __runCreateMultipleTransaction,
  runMoveTransaction: __runMoveTransaction,
  runMoveManyTransaction: __runMoveManyTransaction,
  runResetCompleteByNoteIdsTransaction: __runResetCompleteByNoteIdsTransaction,
  updateById: __updateById,
};
export default NoteItemsRepository;
