import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __duplicate from "./__duplicate.js";
import __getById from "./__getById.js";
import __getByNoteId from "./__getByNoteId.js";
import __prepareToCreate from "./__prepareToCreate.js";
import __updateById from "./__updateById.js";

const NotesValuesService = {
  create: __create,
  deleteById: __deleteById,
  duplicate: __duplicate,
  getById: __getById,
  getByNoteId: __getByNoteId,
  prepareToCreate: __prepareToCreate,
  updateById: __updateById,
};
export default NotesValuesService;
