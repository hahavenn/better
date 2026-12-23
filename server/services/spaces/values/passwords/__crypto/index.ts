import __decryptEntry from "./__decryptEntry.js";
import __encryptEntry from "./__encryptEntry.js";
import __getKeyFingerprint from "./__getKeyFingerprint.js";
import __unlockVault from "./__unlockVault.js";
import __verifyKey from "./__verifyKey.js";
import __wrapServerKey from "./__wrapServerKey.js";

const PasswordCrypto = {
  decryptEntry: __decryptEntry,
  encryptEntry: __encryptEntry,
  getKeyFingerprint: __getKeyFingerprint,
  unlockVault: __unlockVault,
  verifyKey: __verifyKey,
  wrapServerKey: __wrapServerKey,
};

export default PasswordCrypto;
