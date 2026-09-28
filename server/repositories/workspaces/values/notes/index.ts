import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __getByWorkspaceId from "./__getByWorkspaceId.js";
import __runCreateMultipleWithNotesValuesTransaction from "./__runCreateMultipleWithNotesValuesTransaction.js";
import __runDeleteByWorkspaceIdTransaction from "./__runDeleteByWorkspaceIdTransaction.js";
import __runSetAfterIdByIdTransaction from "./__runSetAfterIdByIdTransaction.js";
import __runTouchByIdsTransaction from "./__runTouchByIdsTransaction.js";
import __updateById from "./__updateById.js";

const NotesRepository = {
  create: __create,
  deleteById: __deleteById,
  getById: __getById,
  getByWorkspaceId: __getByWorkspaceId,
  runCreateMultipleWithNotesValuesTransaction:
    __runCreateMultipleWithNotesValuesTransaction,
  runDeleteByWorkspaceIdTransaction: __runDeleteByWorkspaceIdTransaction,
  runSetAfterIdByIdTransaction: __runSetAfterIdByIdTransaction,
  runTouchByIdsTransaction: __runTouchByIdsTransaction,
  updateById: __updateById,
};
export default NotesRepository;
