import { describe, expect, it, vi } from "vitest";

import runMoveTransaction from "~~/server/repositories/spaces/values/notes/items/noteItems/__runMoveTransaction.js";

describe("noteItems repository runMoveTransaction", () => {
  it("updates relation, completion and timestamp through the supplied transaction", async () => {
    const moved = {
      id: "value-id",
      noteId: "target-note-id",
    };
    const returning = vi.fn().mockResolvedValue([
      moved,
    ]);
    const where = vi.fn(() => ({
      returning,
    }));
    const set = vi.fn(() => ({
      where,
    }));
    const update = vi.fn(() => ({
      set,
    }));

    const result = await runMoveTransaction(
      {
        update,
      } as never,
      "value-id",
      "target-note-id",
      false,
      "2026-01-01T00:00:00.000Z",
    );

    expect(set).toHaveBeenCalledWith({
      complete: false,
      noteId: "target-note-id",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(result).toBe(moved);
  });
});
