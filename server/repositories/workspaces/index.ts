import __create from "./__create.js";
import __deleteById from "./__deleteById.js";
import __getById from "./__getById.js";
import __getWithFilters from "./__getWithFilters.js";
import __runDeleteByUserIdTransaction from "./__runDeleteByUserIdTransaction.js";
import __runTouchByIdTransaction from "./__runTouchByIdTransaction.js";
import __updateById from "./__updateById.js";

const WorkspacesRepository = {
  create: __create,
  deleteById: __deleteById,
  getById: __getById,
  getWithFilters: __getWithFilters,
  runDeleteByUserIdTransaction: __runDeleteByUserIdTransaction,
  runTouchByIdTransaction: __runTouchByIdTransaction,
  updateById: __updateById,
};
export default WorkspacesRepository;
