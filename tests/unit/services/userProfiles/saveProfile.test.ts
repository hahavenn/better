/**
 * Atomic owner profile writes.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import png from "~~/tests/helpers/files/__png.js";
import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import saveProfile from "~~/server/services/userProfiles/__saveProfile.js";

const { updateMock, publishMock, loggerMock, capacityWriteMock } = vi.hoisted(
  () => ({
    updateMock: vi.fn(),
    publishMock: vi.fn(),
    loggerMock: vi.fn(),
    capacityWriteMock: vi.fn(),
  }),
);
vi.mock("#imports", () => ({
  logger: loggerMock,
}));
vi.mock("~~/server/services/storage/index.js", () => ({
  default: {
    write: capacityWriteMock,
  },
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: {
    publish: publishMock,
  },
}));
vi.mock("~~/server/repositories/userProfiles/index.js", () => ({
  default: {
    updateByUserId: updateMock,
  },
}));

describe("saveProfile", () => {
  beforeEach(() => {
    updateMock.mockReset();
    publishMock.mockReset();
    loggerMock.mockReset();
    capacityWriteMock
      .mockReset()
      .mockImplementation(
        async (_sizes: number[], run: () => Promise<unknown>) => ({
          data: await run(),
        }),
      );
  });
  it("refuses a prepared avatar before publication when shared capacity is exhausted", {
    tags: [
      "files",
    ],
  }, async () => {
    const error = CustomError.create({
      code: CustomError.codes.STORAGE,
      message: "File storage quota exceeded",
    });
    capacityWriteMock.mockResolvedValue({
      error,
    });
    const { avatar: _avatar, ...fields } = createBaseData();
    const file = new File(
      [
        png(),
      ],
      "avatar.png",
      {
        type: "image/png",
      },
    );
    expect(
      await saveProfile(
        "owner",
        {
          ...fields,
          avatarAction: "replace",
        },
        file,
      ),
    ).toEqual({
      error,
    });
    expect(capacityWriteMock).toHaveBeenCalledWith(
      [
        file.size,
      ],
      expect.any(Function),
    );
    expect(publishMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });
  it("writes the complete normalized profile once and returns the saved projection", async () => {
    const { avatar: _avatar, ...fields } = createBaseData();
    const data = {
      ...fields,
      avatarAction: "keep" as const,
    };
    updateMock.mockResolvedValue({
      data: {
        ...fields,
        avatar: null,
        userId: "owner",
        createdAt: "2026-11-17T00:00:00.000Z",
      },
    });
    await expect(saveProfile("owner", data)).resolves.toEqual({
      data: createBaseData(),
    });
    expect(updateMock).toHaveBeenCalledExactlyOnceWith(
      "owner",
      fields,
      undefined,
    );
  });
  it("preserves a failed write without projecting undefined data", async () => {
    const result = {
      error: {
        code: CustomError.codes.RETRY,
        message: "Unavailable",
      },
    };
    updateMock.mockResolvedValue(result);
    const { avatar: _avatar, ...fields } = createBaseData();
    await expect(
      saveProfile("owner", {
        ...fields,
        avatarAction: "keep",
      }),
    ).resolves.toEqual(result);
  });
  it("passes explicit deletion to the atomic repository write", async () => {
    const { avatar: _avatar, ...fields } = createBaseData();
    updateMock.mockResolvedValue({
      data: createBaseData(),
    });
    await saveProfile("owner", {
      ...fields,
      avatarAction: "remove",
    });
    expect(updateMock).toHaveBeenCalledWith("owner", fields, null);
  });
  it("publishes validated square bytes before committing the generated version", async () => {
    const { avatar: _avatar, ...fields } = createBaseData();
    const file = new File(
      [
        png(),
      ],
      "avatar.png",
      {
        type: "image/png",
      },
    );
    publishMock.mockImplementation(async (_namespace, _id, _files, commit) =>
      commit(),
    );
    updateMock.mockImplementation(async (_owner, data, avatar) => ({
      data: {
        ...data,
        avatar,
      },
    }));
    const result = await saveProfile(
      "owner",
      {
        ...fields,
        avatarAction: "replace",
      },
      file,
    );
    expect(result).toMatchObject({
      data: {
        avatar: {
          width: 8,
          height: 8,
          size: file.size,
        },
      },
    });
    expect(publishMock).toHaveBeenLastCalledWith(
      "userAvatars",
      expect.any(String),
      [
        {
          id: expect.any(String),
          file,
        },
      ],
      expect.any(Function),
    );
  });
  it("rejects invalid bytes or non-square images without publishing or committing", async () => {
    const { avatar: _avatar, ...fields } = createBaseData();
    await Promise.all(
      [
        png(8, 9),
        Buffer.from("not png"),
        png(1025, 1),
      ].map(async (bytes) => {
        const result = await saveProfile(
          "owner",
          {
            ...fields,
            avatarAction: "replace",
          },
          new File(
            [
              new Uint8Array(bytes),
            ],
            "x.png",
          ),
        );
        expect(result).toHaveProperty("error.code", CustomError.codes.INVALID);
      }),
    );
    expect(updateMock).not.toHaveBeenCalled();
    expect(publishMock).not.toHaveBeenCalled();
  });
  it("does not commit on publication failure and maps unexpected errors safely", async () => {
    const { avatar: _avatar, ...fields } = createBaseData();
    publishMock.mockRejectedValue(new Error("private storage path"));
    const result = await saveProfile(
      "owner",
      {
        ...fields,
        avatarAction: "replace",
      },
      new File(
        [
          png(),
        ],
        "x.png",
      ),
    );
    expect(result).toHaveProperty("error.code", CustomError.codes.FATAL);
    expect(updateMock).not.toHaveBeenCalled();
    expect(loggerMock).toHaveBeenCalledWith(
      "Profile avatar publication failed",
    );
  });
});
