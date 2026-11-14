import __context from "./__context.js";
import __create from "./__create.js";
import __exclusive from "./__exclusive.js";
import __path from "./__path.js";
import __remove from "./__remove.js";
import __stale from "./__stale.js";

/**
 * Private original storage and resumable transfer operations.
 *
 * @description
 * The public surface shares the same store and locker as its internal methods.
 * Implementations import the context directly rather than this assembly module.
 */
const FilesStorage = {
  store: __context.store,
  locker: __context.locker,
  path: __path,
  create: __create,
  remove: __remove,
  exclusive: __exclusive,
  stale: __stale,
};
export default FilesStorage;
