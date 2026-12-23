import deriveKey from "./__deriveKey.js";
import encodeBase64 from "./__encodeBase64.js";
import getRandomBytes from "./__getRandomBytes.js";
import openKey from "./__openKey.js";
import protectKey from "./__protectKey.js";

const passwordCrypto = {
  deriveKey,
  encodeBase64,
  getRandomBytes,
  openKey,
  protectKey,
};

export default passwordCrypto;
