import __create from "./__create.js"
import __deleteById from "./__deleteById.js"
import __getById from "./__getById.js"
import __prepareToCreate from "./__prepareToCreate.js"
import __updateById from "./__updateById.js"

const NotesValuesService = {
  prepareToCreate: __prepareToCreate,
  create: __create,
  getById: __getById,
  deleteById: __deleteById,
  updateById: __updateById
}
export default NotesValuesService