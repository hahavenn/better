import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __getByNoteId from "./__getByNoteId.js";
import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js";
import __runDeleteByNoteIdTransaction from "./__runDeleteByNoteIdTransaction.js";
import __runResetCompleteByNoteIdTransaction from "./__runResetCompleteByNoteIdTransaction.js";
import __updateById from "./__updateById.js";

const NotesValuesRepository = {
  create: __create,
  deleteById: __deleteById,
  getById: __getById,
  getByNoteId: __getByNoteId,
  runCreateMultipleTransaction: __runCreateMultipleTransaction,
  runDeleteByNoteIdTransaction: __runDeleteByNoteIdTransaction,
  runResetCompleteByNoteIdTransaction: __runResetCompleteByNoteIdTransaction,
  updateById: __updateById,
};
export default NotesValuesRepository;
