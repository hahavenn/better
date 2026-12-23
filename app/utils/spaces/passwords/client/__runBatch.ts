import type {
  PasswordCommandPayloads,
  PasswordEntryToImport,
  PasswordVaultAccess,
} from "~~/shared/types/spaces/values/passwords/index.js";
import type createContext from "./__context.js";

/**
 * Stage an import or key rotation and publish it atomically.
 *
 * @description
 * Before publication a failed attempt can be cancelled. If the commit
 * response is lost, check the receipt before deciding whether to discard
 * pending rows.
 * @param context - Command sender and lifetime of the current client
 * @param auth - Access at the start of the operation
 * @param params - Operation kind, target row count and any replacement
 *   envelope
 * @param nextKey - New data key for rotation, or null for import
 * @param read - Import producer, or null for server-side rotation
 * @param advance - Receives the staged row count
 * @param cancel - Cancellation signal for staging
 * @param beforeCommit - Optional notification that publication is starting
 * @return Confirmed receipt
 */
export default async function (
  context: ReturnType<typeof createContext>,
  auth: PasswordVaultAccess,
  params: Pick<
    PasswordCommandPayloads["start"],
    "kind" | "total" | "protection"
  >,
  nextKey: string | null,
  read:
    | ((
        write: (rows: PasswordEntryToImport[]) => Promise<void>,
      ) => Promise<void>)
    | null,
  advance: (count: number) => void,
  cancel = context.signal,
  beforeCommit?: () => void,
) {
  const { send, signal } = context;
  const operationId = crypto.randomUUID();
  const base = {
    operationId,
    access: auth,
  };
  let publishing = false;

  try {
    const start = await send(
      "start",
      {
        ...base,
        ...params,
      },
      cancel,
    );
    let offset = start.offset;

    /**
     * Advance only after the server acknowledges a complete part.
     *
     * @param records - Import records or an empty array for key rotation
     */
    async function write(records: PasswordEntryToImport[]) {
      const receipt = await send(
        "part",
        {
          ...base,
          offset,
          nextKey,
          records,
        },
        cancel,
      );

      if (receipt.offset <= offset || receipt.state !== "pending") {
        throw new Error("invalid");
      }

      offset = receipt.offset;
      advance(offset);
    }

    /**
     * Request server-side rotation until the full revision has been staged.
     */
    async function rotate(): Promise<void> {
      if (offset < params.total) {
        await write([]);

        return rotate();
      }
    }

    if (read) {
      await read(write);
    } else {
      await rotate();
    }

    cancel.throwIfAborted();

    if (offset !== params.total) {
      throw new Error("invalid");
    }

    beforeCommit?.();
    publishing = true;

    try {
      const committed = await send("commit", {
        ...base,
        nextKey,
      });

      if (committed.state !== "done") {
        throw new Error("invalid");
      }

      return committed;
    } catch (error) {
      if (!signal.aborted) {
        const status = await send("status", base).catch(() => {
          throw error;
        });

        if (status.state === "done") {
          return status;
        }

        if (status.state === "pending") {
          publishing = false;
        }
      }

      throw error;
    }
  } finally {
    if (!(publishing || signal.aborted)) {
      await send("cancel", base).catch(() => null);
    }
  }
}
