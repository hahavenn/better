import __create from "./__create.js"
import __deleteById from "./__deleteById.js"
import __getFullById from "./__getFullById.js"
import __getWithFilters from "./__getWithFilters.js"
import __getById from "./__getById.js"
import __updateById from "./__updateById.js"

const WorkspacesService = {
  getWithFilters: __getWithFilters,
  create: __create,
  getFullById: __getFullById,
  updateById: __updateById,
  deleteById: __deleteById,
  getById: __getById
}
export default WorkspacesService