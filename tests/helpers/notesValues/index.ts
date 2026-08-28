import __createBaseData from "./__createBaseData.js";
import __ensureNotInDb from "./__ensureNotInDb.js";
import __getByIdFromDb from "./__getByIdFromDb.js";
import __getByNoteId from "./__getByNoteId.js";

const NotesValuesHelper = {
  createBaseData: __createBaseData,
  ensureNotInDb: __ensureNotInDb,
  getByIdFromDb: __getByIdFromDb,
  getByNoteId: __getByNoteId,
};
export default NotesValuesHelper;
