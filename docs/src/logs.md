# Logs

The server uses [Pino](https://getpino.io/) to write structured error logs in JSON Lines format.

## Log destinations

The logger supports two destinations defined by `LOG_TYPES`:

- `LOG_TYPES.ALL` writes general errors to `logs/all.logs`. This is the default when no type is provided.
- `LOG_TYPES.DATABASE` writes database-specific errors to `logs/database.logs`.

Both destinations use the Pino `error` level. Each entry contains the logged value and a stack trace generated at the call site. During development, the value is also written to `console.error`.

## Location

Log files are stored in the `logs/` directory under the server process's current working directory. Run the application from the project root to keep them in `<project root>/logs`. Pino creates the directory when necessary, and Git ignores it.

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

Calling `logger(error)` without options writes the error to `all.logs`.

## Logger options

<<< ../../server/utils/logger/logger.ts#loggerOptions

## Logger definition

<<< ../../server/utils/logger/logger.ts#logger

## Password spaces

Record stable actions such as `passwords.save` and the safe status of failures. Exclude request and response bodies, credentials, keys, envelopes, clipboard values, search terms, row fields and imported data from logs, traces and error reports. Apply this restriction at the proxy as well as inside the application. Use synthetic fixtures for diagnostics. See [Passwords deployment](./entities/spaces/passwords/security.md).
