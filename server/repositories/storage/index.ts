import __databaseSize from "./__databaseSize.js";
import __getSettings from "./__getSettings.js";
import __reservations from "./__reservations.js";
import __update from "./__update.js";

/**
 * Persist policy revisions and inspect database size and upload reservations.
 *
 * @description
 * Database operations remain behind this repository; admission and filesystem
 * checks belong to the service and storage infrastructure.
 */
const StorageRepository = {
  databaseSize: __databaseSize,
  getSettings: __getSettings,
  reservations: __reservations,
  update: __update,
};
export default StorageRepository;
