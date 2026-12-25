import __attachment from "./__attachment.js";
import __change from "./__change.js";
import __clear from "./__clear.js";
import __logFile from "./__logFile.js";
import __remove from "./__remove.js";
import __report from "./__report.js";
import __reportSettings from "./__reportSettings.js";
import __reports from "./__reports.js";

/**
 * Validate administrative requests before passing them to their services.
 */
const AdminValidator = {
  attachment: __attachment,
  change: __change,
  clear: __clear,
  logFile: __logFile,
  remove: __remove,
  report: __report,
  reportSettings: __reportSettings,
  reports: __reports,
};
export default AdminValidator;
