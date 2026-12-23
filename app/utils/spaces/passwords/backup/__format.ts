const MAGIC = new TextEncoder().encode("BETTER");

/**
 * File signature, header layout and payload limits for version 1 backups.
 *
 * @description
 * The header includes three format bytes, a 16-byte salt and an 8-byte IV
 * prefix after the signature. Both reader and writer use this layout.
 */
const BACKUP_FORMAT = {
  MAGIC,
  HEADER_SIZE: MAGIC.length + 3 + 16 + 8,
  BLOCK_SIZE: 65_536,
  METADATA: JSON.stringify({
    type: "passwords",
    version: 1,
  }),
} as const;

export default BACKUP_FORMAT;
