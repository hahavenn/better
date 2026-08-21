import __createBaseData from "./__createBaseData.js";
import __ensureNotInDb from "./__ensureNotInDb.js";
import __getByWorkspaceId from "./__getByWorkspaceId.js";

const NotesHelper = {
  createBaseData: __createBaseData,
  ensureNotInDb: __ensureNotInDb,
  getByWorkspaceId: __getByWorkspaceId,
};
export default NotesHelper;
