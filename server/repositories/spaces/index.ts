import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __getWithFilters from "./__getWithFilters.js";
import __runTouchByIdTransaction from "./__runTouchByIdTransaction.js";
import __updateById from "./__updateById.js";
import __updateDeletionProtection from "./__updateDeletionProtection.js";

const SpacesRepository = {
  create: __create,
  deleteById: __deleteById,
  getById: __getById,
  getWithFilters: __getWithFilters,
  runTouchByIdTransaction: __runTouchByIdTransaction,
  updateById: __updateById,
  updateDeletionProtection: __updateDeletionProtection,
};
export default SpacesRepository;
