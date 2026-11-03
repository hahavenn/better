import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __duplicate from "./__duplicate.js";
import __getById from "./__getById.js";
import __getFullById from "./__getFullById.js";
import __getWithFilters from "./__getWithFilters.js";
import __updateById from "./__updateById.js";
import __updateDeletionProtection from "./__updateDeletionProtection.js";

const SpacesService = {
  create: __create,
  deleteById: __deleteById,
  duplicate: __duplicate,
  getById: __getById,
  getFullById: __getFullById,
  getWithFilters: __getWithFilters,
  updateById: __updateById,
  updateDeletionProtection: __updateDeletionProtection,
};
export default SpacesService;
