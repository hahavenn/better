/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import NoteFilesValidator from "~~/shared/validators/spaces/values/notes/items/files/index.js";

describe("NoteFilesValidator.toCreateUploads", () => {
  it("requires a valid note and space alongside ordered originals", () => {
    const body = {
      files: [
        createBaseData(),
      ],
      noteId: createBaseData().id,
      spaceId: createBaseData().id,
    };
    expect(NoteFilesValidator.toCreateUploads(body)).toEqual({
      data: {
        ...body,
        replacement: null,
      },
    });
    expect(
      NoteFilesValidator.toCreateUploads({
        ...body,
        noteId: null,
      }),
    ).toHaveProperty("error");
    expect(
      NoteFilesValidator.toCreateUploads({
        ...body,
        spaceId: "wrong",
      }),
    ).toHaveProperty("error");
    expect(
      NoteFilesValidator.toCreateUploads({
        files: body.files,
      }),
    ).toHaveProperty("error");
  });

  it("accepts exactly one replacement and rejects partial or malformed identities", () => {
    const body = {
      files: [
        createBaseData(),
      ],
      noteId: createBaseData().id,
      spaceId: createBaseData().id,
      replacement: {
        itemId: createBaseData().id,
        fileId: createBaseData().id,
      },
    };
    expect(NoteFilesValidator.toCreateUploads(body)).toEqual({
      data: body,
    });
    expect(
      NoteFilesValidator.toCreateUploads({
        ...body,
        replacement: null,
      }),
    ).toHaveProperty("data");
    for (const replacement of [
      {},
      {
        itemId: body.replacement.itemId,
      },
      {
        ...body.replacement,
        fileId: "wrong",
      },
      {
        ...body.replacement,
        extra: true,
      },
    ]) {
      expect(
        NoteFilesValidator.toCreateUploads({
          ...body,
          replacement,
        }),
      ).toHaveProperty("error");
    }
    expect(
      NoteFilesValidator.toCreateUploads({
        ...body,
        files: [
          ...body.files,
          createBaseData(),
        ],
      }),
    ).toHaveProperty("error");
  });
});
