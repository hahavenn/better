import __create from "./__create.js"
import __deleteById from "./__deleteById.js"
import __getById from "./__getById.js"
import __getWithFilters from "./__getWithFilters.js"
import __updateById from "./__updateById.js"

const WorkspacesRepository = {
  getById: __getById,
  getWithFilters: __getWithFilters,
  updateById: __updateById,
  create: __create,
  deleteById: __deleteById
}
export default WorkspacesRepository