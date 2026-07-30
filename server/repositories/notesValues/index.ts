import __create from "./__create.js"
import __deleteById from "./__deleteById.js"
import __getById from "./__getById.js"
import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js"
import __runDeleteByNoteIdTransaction from "./__runDeleteByNoteIdTransaction.js"
import __updateById from "./__updateById.js"

const NotesValuesRepository = {
  runDeleteByNoteIdTransaction: __runDeleteByNoteIdTransaction,
  runCreateMultipleTransaction: __runCreateMultipleTransaction,
  create: __create,
  getById: __getById,
  deleteById: __deleteById,
  updateById: __updateById
}
export default NotesValuesRepository