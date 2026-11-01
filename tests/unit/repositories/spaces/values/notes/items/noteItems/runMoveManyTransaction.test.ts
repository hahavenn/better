import { describe, expect, it, vi } from "vitest";

import runMoveManyTransaction from "~~/server/repositories/spaces/values/notes/items/noteItems/__runMoveManyTransaction.js";

describe("noteItems repository runMoveManyTransaction", () => {
  it("updates the strict selection and returns it in source order", async () => {
    const selected = [
      {
        id: "first-id",
      },
      {
        id: "second-id",
      },
    ];
    const moved = [
      {
        id: "second-id",
        noteId: "target-note-id",
      },
      {
        id: "first-id",
        noteId: "target-note-id",
      },
    ];
    const selectFor = vi.fn().mockResolvedValue(selected);
    const returning = vi.fn().mockResolvedValue(moved);
    const set = vi.fn(() => ({
      where: () => ({
        returning,
      }),
    }));
    const tx = {
      select: () => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              for: selectFor,
            }),
          }),
        }),
      }),
      update: () => ({
        set,
      }),
    };

    const result = await runMoveManyTransaction(
      tx as never,
      "source-note-id",
      [
        "second-id",
        "first-id",
      ],
      "target-note-id",
      true,
      "2026-01-01T00:00:00.000Z",
    );

    expect(set).toHaveBeenCalledWith({
      complete: false,
      noteId: "target-note-id",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(result).toEqual([
      moved[1],
      moved[0],
    ]);
  });
});
