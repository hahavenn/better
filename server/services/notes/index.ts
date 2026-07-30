import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __prepareToCreate from "./__prepareToCreate.js";
import __updateById from "./__updateById.js";

const NotesService = {
  create: __create,
  prepareToCreate: __prepareToCreate,
  deleteById: __deleteById,
  updateById: __updateById,
  getById: __getById
}
export default NotesService