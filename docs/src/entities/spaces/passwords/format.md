# Password file formats

Both formats are assembled in the browser. The API supplies full entry projections under the vault's access checks. The import client reads local files, verifies the contents and sends accepted entry fields to the API for server-side encryption. The file password is independent of space and account credentials.

## CSV

Export writes UTF-8, a header of `login,password,description` and CRLF record separators. Each value is double-quoted and embedded double quotes are doubled. Values retain whitespace, line breaks and potential spreadsheet formulas. CSV is plaintext. It omits timestamps, internal IDs and space settings.

```csv
login,password,description
"reader","example only","City library"
"alex@example.org","example only","Mail, personal"
```

The CSV worker reads 32 KiB slices with a streaming UTF-8 decoder and comma-delimited parser. It accepts a BOM, skips empty lines and preserves text. A quoted multi-line cell belongs to one record. The header sets the expected width. The UI can match known columns or let the user map them. The password column is required. Optional columns can be skipped. Column choices must be distinct. CSV entries receive import timestamps.

## Better version 1

Names follow `<name>.<space-type>.better`. The suggested name is `backup-YYYY-MM-DD.passwords.better`. The reader checks the signature, version, authenticated metadata and final block independently of the filename.

| Byte offset | Size | Header field                                                       |
| ----------- | ---- | ------------------------------------------------------------------ |
| 0           | 6    | ASCII `BETTER`                                                     |
| 6           | 1    | Version 1                                                          |
| 7           | 1    | Header length 33                                                   |
| 8           | 1    | Profile 1, the [Argon2id parameters](./security.md) used by Better |
| 9           | 16   | Fresh salt                                                         |
| 25          | 8    | Fresh IV prefix                                                    |

Each block has a one-byte type, a four-byte unsigned big-endian ciphertext length and that many encrypted bytes including the 16-byte tag. Plaintext blocks contain 1 through 65,536 bytes. AES-GCM uses the header's IV prefix followed by the zero-based unsigned big-endian 32-bit block index. Additional authenticated data concatenates the entire header, that index and the five-byte block prefix.

1. Type 0 is the exact UTF-8 metadata `{"type":"passwords","version":1}`.
2. Type 1 carries UTF-8 newline-delimited JSON records. Each includes `login`, `password`, `description`, `createdAt` and `updatedAt`. A block may split a character or record. Timestamps are UTC with millisecond precision. The two timestamps can both be null for undated input. A supplied creation date cannot exceed the modification date.
3. Type 2 closes the stream with JSON containing `count` and `length` in that order. Length counts plaintext record bytes including newlines. The reader checks these totals, the final newline, UTF-8 completion and exact end of file.

## Import decisions

Review and confirmation use separate passes. Exact duplicate detection compares all three unmodified fields, ignoring timestamps. The reader compares with existing entries and earlier accepted records from the same file. Skipping duplicates is on by default. Show counts and up to 100 record numbers with safe reasons. An unreadable file, authentication failure, invalid trailer or insufficient capacity prevents publication. A readable file with invalid individual rows can publish the valid subset after confirmation.

The shared space limit is 100. Full reads without explicit IDs and import batches also target 1 MiB by ciphertext length or encoded record bytes respectively. A single larger row travels alone. Lists and explicit lookups remain complete. The [batch protocol](./lifecycle.md) keeps staged rows invisible through verification. The browser streams to a writable file where available, otherwise it buffers the download and releases its object URL afterward.
