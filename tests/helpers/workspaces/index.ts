import __create from "./__create.js";
import __delete from "./__delete.js";
import __duplicate from "./__duplicate.js";
import __ensureNotInDb from "./__ensureNotInDb.js";
import __expectToMatch from "./__expectToMatch.js";
import __get from "./__get.js";
import __getById from "./__getById.js";
import __getByIdFromDb from "./__getByIdFromDb.js";
import __patch from "./__patch.js";
import WorkspacesNotesHelper from "./notes/index.js";

const WorkspacesHelper = {
  create: __create,
  delete: __delete,
  duplicate: __duplicate,
  ensureNotInDb: __ensureNotInDb,
  expectToMatch: __expectToMatch,
  get: __get,
  getById: __getById,
  getByIdFromDb: __getByIdFromDb,
  notes: WorkspacesNotesHelper,
  patch: __patch,
};
export default WorkspacesHelper;
