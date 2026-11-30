import claim from "./__claim.js";
import close from "./__close.js";
import createContext from "./__context.js";
import list from "./__list.js";
import read from "./__read.js";
import release from "./__release.js";
import remove from "./__remove.js";
import write from "./__write.js";

/**
 * Assemble account-scoped recording storage operations.
 *
 * @param ownerId - Authenticated account owning these drafts
 * @return Operations with one explicit lifetime
 */
export default function (ownerId: string) {
  const context = createContext(ownerId);
  const recovery = {
    claim: claim.bind(null, context),
    close: close.bind(null, context),
    list: list.bind(null, context),
    read: read.bind(null, context),
    release: release.bind(null, context),
    remove: remove.bind(null, context),
    write: write.bind(null, context),
  };
  return recovery;
}
