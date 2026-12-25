import __append from "./__append.js";
import __destination from "./__destination.js";
import __inventory from "./__inventory.js";
import __maintain from "./__maintain.js";
import __migrate from "./__migrate.js";
import __openLog from "./__openLog.js";
import __removeLog from "./__removeLog.js";
import __serialize from "./__serialize.js";

/**
 * Shared operations for Pino writers, retention and administrator requests.
 *
 * @description
 * Use serialize around operations that mutate files or acquire snapshots.
 * Reading an already opened snapshot can proceed outside the queue.
 */
const LogStorage = {
  append: __append,
  destination: __destination,
  inventory: __inventory,
  maintain: __maintain,
  migrate: __migrate,
  openLog: __openLog,
  remove: __removeLog,
  serialize: __serialize,
};
export default LogStorage;
