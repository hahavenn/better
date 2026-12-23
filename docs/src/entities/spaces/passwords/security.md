# Passwords protection and deployment

## Trust boundary

Better performs entry encryption and decryption on the server. The authenticated browser and API exchange plaintext fields over HTTPS. In master mode the browser also sends the unwrapped data key with commands that need it. The master password and encrypted-copy password stay in the browser. Anyone controlling the running API, the delivered client code or an unlocked browser may gain access to entries. Space names, descriptions, counts, revisions, row identifiers, lengths and timestamps can reveal information even with encrypted entry fields.

The data key is 32 random bytes. The server verifies its SHA-256 fingerprint using a constant-time comparison. Each row is UTF-8 JSON containing login, password and description, protected with AES-256-GCM using a fresh 12-byte IV. The stored `v1.` payload includes the authentication tag. Authenticated context binds the row to its vault context, space, entry ID, generation and version. Reject authentication failures before returning fields. Release owned byte buffers in cleanup paths. JavaScript strings, the clipboard and previously downloaded files cannot be reliably wiped by locking.

| Mode    | Stored envelope                                                                                                                                                                                                 | Who can open it                                                                                                                                            |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Master  | Client envelope with profile, salt, IV and wrapped data key. The browser derives a non-extractable wrapping key using Argon2id version 19, 65,536 KiB, three iterations, parallelism four and a 32-byte output. | The owner supplies the master password to the browser. The browser authenticates the envelope locally before requesting entries. There is no recovery key. |
| Account | Server envelope with key ID, IV and wrapped data key. The browser sends a null data key.                                                                                                                        | An authenticated owner can use the space whenever the API can load the stored wrapping key.                                                                |

An existing master-password change rewraps the current key. It does not revoke copies of previously exposed keys, envelopes, data or exports. Moving from account access to master mode generates a new data key and re-encrypts all current rows. See [lifecycle](./lifecycle.md) for revision checks and cancellation.

## Provisioning and recovery

1. Provide a trusted HTTPS origin, including in local development. Verify the application can load its worker modules and WebAssembly in the deployed browser. Check proxy limits against the largest supported request. One large row can exceed the file batch target.
2. Supply `BETTER_PASSWORDS_KEK_RING` as a private JSON object mapping key IDs to canonical Base64 encodings of 32 random bytes. Set `BETTER_PASSWORDS_ACTIVE_KEK_ID` to an existing ID for new server envelopes. The tracked example is public development material. Generate independent production keys outside the repository and keep them out of public runtime configuration.
3. Keep all instances consistent. Provision a new ID everywhere before switching the active ID. Retain previous IDs and their original bytes while any live envelope or retained database backup depends on them. Changing the active ID leaves older envelopes under their stored IDs.
4. Back up the key ring separately from the database under restricted access. Test recovery in isolation by opening a known synthetic account-mode entry under its stored ID. Missing or malformed keys cause an explicit failure. Restore the original bytes under the original ID. Generating a replacement under the same name cannot recover earlier ciphertext.
5. Exclude request and response bodies from application, proxy and telemetry logs. Keep errors and operation receipts free of field values, keys and file contents. See [logging](../../../logs.md).

## Release order

The feature is part of the initial `0000` schema. A fresh database can initialize from it. For an existing installation with an already-recorded migration, prepare and rehearse a forward schema change against a restored copy first. Editing a previously applied migration will not bring that installation up to date. Never use a development reset to migrate production.

Deploy the schema and keys before enabling clients. Ensure every serving version understands the new space type. Exercise both creation modes, a locked reload, protection changes and a backup round trip with synthetic data. A release predating Passwords cannot safely serve the new type. Keep a compatible build or fix forward while preserving the database and the complete key ring.
