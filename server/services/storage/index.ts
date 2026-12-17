import __overview from "./__overview.js";
import __reserve from "./__reserve.js";
import __update from "./__update.js";
import __write from "./__write.js";

/**
 * Coordinate file admission and administrative capacity policy operations.
 *
 * @description
 * Public operations return application results; HTTP callers choose response
 * statuses. The shared coordinator protects admission and policy updates.
 */
const StorageService = {
  overview: __overview,
  reserve: __reserve,
  update: __update,
  write: __write,
};
export default StorageService;
