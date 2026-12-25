# Logs

The server uses [Pino](https://getpino.io/) to write structured error logs in JSON Lines format.

## Log destinations

The logger supports two destinations defined by `LOG_TYPES`:

- `LOG_TYPES.ALL` writes general errors to `logs/general/`. This is the default when no type is provided.
- `LOG_TYPES.DATABASE` writes database-specific errors to `logs/database/`.

Both destinations use the Pino `error` level. Each entry contains the logged value and a stack trace generated at the call site. During development, the value is also written to `console.error`.

## Location

Log files are stored in the `logs/` directory under the server process's current working directory. Run the application from the project root to keep them in `<project root>/logs`. The server creates the directory when necessary, and Git ignores it.

The path is based on `process.cwd()` rather than the logger module's compiled location, so it remains consistent after the Nitro server is bundled.

Log entries can contain internal errors and application data. Do not commit or expose the files publicly.

## Source files

- [`server/constants/logs.ts`](https://github.com/hahavenn/better/blob/main/server/constants/logs.ts) defines the supported log destinations.
- [`server/utils/logger/logger.ts`](https://github.com/hahavenn/better/blob/main/server/utils/logger/logger.ts) configures Pino and exports the logger function.

## Usage

```typescript
import { isPostgreSQLError, logger } from "#imports";

import LOG_TYPES from "~~/server/constants/logs.js";

logger(error, {
  type: isPostgreSQLError(error) ? LOG_TYPES.DATABASE : undefined,
});
```

Calling `logger(error)` without options writes the error to the general channel.

## Rotation and maintenance

The development-only `POST /api/dev/log` accepts same-site JSON events up to 65,536 bytes, redacts sensitive field names and writes to `logs/dev/`. Keep secrets out of messages. Each category uses UTC `YYYY-MM-DD.log` names with numbered parts such as `2026-12-25.1.log`. At startup the server moves recognized flat legacy files into separate parts using the UTC day of their last modification. This requires hard-link support on the same filesystem. Check stderr for migration failures and keep the original files until migration succeeds.

[Administration](./administration/diagnostics.md#logs) describes the 10 MB rotation, 30-day retention and 200 MB combined limit. Cleanup runs at startup, hourly and before writes. One server process serializes writes and deletion. Use a private persistent directory per instance. Pino replaces oversized records with a marker and reports a full queue or write failure to stderr. Check free space and permissions before retrying. The dedicated test server uses `logs/test/` and the memory suite uses its temporary root.

## Development SQL tracing

Set `BETTER_DB_LOGGING=true` before starting development to print Drizzle SQL templates to stdout. It defaults to false and remains off in production. Bound values are omitted. Raw SQL can contain literals, so always bind sensitive values. Disable tracing and restart when finished. The feedback switch has no effect on these traces or server error files.

## Password spaces

Record stable actions such as `passwords.save` and the safe status of failures. Exclude request and response bodies, credentials, keys, envelopes, clipboard values, search terms, row fields and imported data from logs, traces and error reports. Apply this restriction at the proxy as well as inside the application. Use synthetic fixtures for diagnostics. See [Passwords deployment](./entities/spaces/passwords/security.md).
