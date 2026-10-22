import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __getByNoteId from "./__getByNoteId.js";
import __move from "./__move.js";
import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js";
import __runMoveTransaction from "./__runMoveTransaction.js";
import __runResetCompleteByNoteIdsTransaction from "./__runResetCompleteByNoteIdsTransaction.js";
import __updateById from "./__updateById.js";

const NotesValuesRepository = {
  create: __create,
  deleteById: __deleteById,
  getById: __getById,
  getByNoteId: __getByNoteId,
  move: __move,
  runCreateMultipleTransaction: __runCreateMultipleTransaction,
  runMoveTransaction: __runMoveTransaction,
  runResetCompleteByNoteIdsTransaction: __runResetCompleteByNoteIdsTransaction,
  updateById: __updateById,
};
export default NotesValuesRepository;
