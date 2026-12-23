const CHARACTER_GROUPS = [
  "abcdefghijklmnopqrstuvwxyz",
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  "0123456789",
  "!#$%&()*+,-./:;<=>?@[]^_{|}~",
];

const PASSWORD_LENGTH = 20;
const ALPHABET = CHARACTER_GROUPS.join("");

/**
 * Generate 20 characters with at least one from each required group.
 *
 * @description
 * Discard random bytes outside complete multiples of the alphabet size to
 * avoid bias when selecting a character.
 * @return Password for the editable draft
 */
export default function () {
  const bytes = new Uint8Array(64);
  let password = "";

  do {
    crypto.getRandomValues(bytes);
    password = "";

    for (const byte of bytes) {
      if (byte < 256 - (256 % ALPHABET.length)) {
        password += ALPHABET.charAt(byte % ALPHABET.length);
      }

      if (password.length === PASSWORD_LENGTH) {
        break;
      }
    }
  } while (
    !(
      password.length === PASSWORD_LENGTH &&
      CHARACTER_GROUPS.every((group) =>
        [
          ...password,
        ].some((character) => group.includes(character)),
      )
    )
  );

  return password;
}
