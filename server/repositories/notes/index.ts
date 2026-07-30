import __create from "./__create.js"
import __deleteById from "./__deleteById.js"
import __getById from "./__getById.js"
import __getByWorkspaceId from "./__getByWorkspaceId.js"
import __runCreateMultipleWithNotesValuesTransaction from "./__runCreateMultipleWithNotesValuesTransaction.js"
import __runDeleteByWorkspaceIdTransaction from "./__runDeleteByWorkspaceIdTransaction.js"
import __updateById from "./__updateById.js"

const NotesRepository = {
  getByWorkspaceId: __getByWorkspaceId,
  runDeleteByWorkspaceIdTransaction: __runDeleteByWorkspaceIdTransaction,
  runCreateMultipleWithNotesValuesTransaction: __runCreateMultipleWithNotesValuesTransaction,
  create: __create,
  deleteById: __deleteById,
  updateById: __updateById,
  getById: __getById
}
export default NotesRepository