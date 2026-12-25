import __clear from "./__clear.js";
import __download from "./__download.js";
import __list from "./__list.js";
import __read from "./__read.js";

/**
 * Read and manage the private files produced by all server log channels.
 */
const LogsService = {
  clear: __clear,
  download: __download,
  list: __list,
  read: __read,
};
export default LogsService;
