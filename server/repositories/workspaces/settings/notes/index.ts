import __getByWorkspaceId from "./__getByWorkspaceId.js";
import __getByWorkspaceIds from "./__getByWorkspaceIds.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __runDeleteByWorkspaceIdTransaction from "./__runDeleteByWorkspaceIdTransaction.js";
import __runUpdateByWorkspaceIdTransaction from "./__runUpdateByWorkspaceIdTransaction.js";

const NotesSettingsRepository = {
  runCreateTransaction: __runCreateTransaction,
  getByWorkspaceId: __getByWorkspaceId,
  getByWorkspaceIds: __getByWorkspaceIds,
  runDeleteByWorkspaceIdTransaction: __runDeleteByWorkspaceIdTransaction,
  runUpdateByWorkspaceIdTransaction: __runUpdateByWorkspaceIdTransaction,
};
export default NotesSettingsRepository;
