import __attachment from "./__attachment.js";
import __change from "./__change.js";
import __create from "./__create.js";
import __detail from "./__detail.js";
import __getSettings from "./__getSettings.js";
import __known from "./__known.js";
import __list from "./__list.js";
import __remove from "./__remove.js";
import __updateSettings from "./__updateSettings.js";

/**
 * Persist feedback, query its diagnostics and track live attachment parents.
 */
const ErrorReportsRepository = {
  attachment: __attachment,
  change: __change,
  create: __create,
  detail: __detail,
  getSettings: __getSettings,
  known: __known,
  list: __list,
  remove: __remove,
  updateSettings: __updateSettings,
};
export default ErrorReportsRepository;
