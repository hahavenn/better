import __getBySpaceId from "./__getBySpaceId.js";
import __getBySpaceIds from "./__getBySpaceIds.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __runUpdateBySpaceIdTransaction from "./__runUpdateBySpaceIdTransaction.js";

const NotesSettingsRepository = {
  runCreateTransaction: __runCreateTransaction,
  getBySpaceId: __getBySpaceId,
  getBySpaceIds: __getBySpaceIds,
  runUpdateBySpaceIdTransaction: __runUpdateBySpaceIdTransaction,
};
export default NotesSettingsRepository;
