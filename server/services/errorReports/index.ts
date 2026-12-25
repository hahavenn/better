import ErrorReportsRepository from "~~/server/repositories/errorReports/index.js";

import __attachment from "./__attachment.js";
import __cleanup from "./__cleanup.js";
import __create from "./__create.js";
import __remove from "./__remove.js";

/**
 * Coordinate anonymous publication and protected feedback management.
 *
 * @description
 * Operations involving originals also manage their private storage lifetime.
 * Metadata-only operations delegate to the repository.
 */
const ErrorReportsService = {
  attachment: __attachment,
  change: ErrorReportsRepository.change,
  cleanup: __cleanup,
  create: __create,
  detail: ErrorReportsRepository.detail,
  getSettings: ErrorReportsRepository.getSettings,
  list: ErrorReportsRepository.list,
  remove: __remove,
  updateSettings: ErrorReportsRepository.updateSettings,
};
export default ErrorReportsService;
