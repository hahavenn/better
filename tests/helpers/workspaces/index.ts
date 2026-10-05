import __create from "./__create.js";
import __createBaseData from "./__createBaseData.js";
import __createOne from "./__createOne.js";
import __delete from "./__delete.js";
import __duplicate from "./__duplicate.js";
import __ensureNotInDb from "./__ensureNotInDb.js";
import __expectToMatch from "./__expectToMatch.js";
import __get from "./__get.js";
import __getById from "./__getById.js";
import __getByIdFromDb from "./__getByIdFromDb.js";
import __patch from "./__patch.js";

const WorkspacesHelper = {
  create: __create,
  createBaseData: __createBaseData,
  createOne: __createOne,
  delete: __delete,
  duplicate: __duplicate,
  ensureNotInDb: __ensureNotInDb,
  expectToMatch: __expectToMatch,
  get: __get,
  getById: __getById,
  getByIdFromDb: __getByIdFromDb,
  patch: __patch,
};
export default WorkspacesHelper;
