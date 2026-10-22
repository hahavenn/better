import __create from "./__create.js";
import __deleteMany from "./__deleteMany.js";
import __getById from "./__getById.js";
import __getByWorkspaceId from "./__getByWorkspaceId.js";
import __moveMany from "./__moveMany.js";
import __runCreateMultipleWithNotesValuesTransaction from "./__runCreateMultipleWithNotesValuesTransaction.js";
import __runSetAfterIdByIdTransaction from "./__runSetAfterIdByIdTransaction.js";
import __runTouchByIdsTransaction from "./__runTouchByIdsTransaction.js";
import __setChecklist from "./__setChecklist.js";
import __updateById from "./__updateById.js";

const NotesRepository = {
  create: __create,
  deleteMany: __deleteMany,
  getById: __getById,
  getByWorkspaceId: __getByWorkspaceId,
  moveMany: __moveMany,
  runCreateMultipleWithNotesValuesTransaction:
    __runCreateMultipleWithNotesValuesTransaction,
  runSetAfterIdByIdTransaction: __runSetAfterIdByIdTransaction,
  runTouchByIdsTransaction: __runTouchByIdsTransaction,
  setChecklist: __setChecklist,
  updateById: __updateById,
};
export default NotesRepository;
