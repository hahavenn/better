import close from "./__close.js";
import createContext from "./__context.js";
import list from "./__list.js";
import remove from "./__remove.js";
import save from "./__save.js";
import update from "./__update.js";

/**
 * Assemble best-effort browser recovery operations for one account.
 *
 * @param ownerId - Authenticated account owning the local originals
 * @return Cache operations with isolated session state and account storage
 */
export default function (ownerId: string) {
  const context = createContext(ownerId);
  const uploadRecovery = {
    close: close.bind(null, context),
    list: list.bind(null, context),
    remove: remove.bind(null, context),
    save: save.bind(null, context),
    update: update.bind(null, context),
  };
  return uploadRecovery;
}
