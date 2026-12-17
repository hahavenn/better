/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/errorReports/__create.js";

const { repositoryMock, storageMock, loggerMock, capacityWriteMock } =
  vi.hoisted(() => ({
    storageMock: {
      publish: vi.fn(),
    },
    loggerMock: vi.fn(),
    capacityWriteMock: vi.fn(),
    repositoryMock: {
      create: vi.fn(),
    },
  }));

vi.mock("#imports", () => ({
  logger: loggerMock,
}));
vi.mock("~~/server/services/storage/index.js", () => ({
  default: {
    write: capacityWriteMock,
  },
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: storageMock,
}));
vi.mock("~~/server/repositories/errorReports/index.js", () => ({
  default: repositoryMock,
}));

describe("error reports service create", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    capacityWriteMock.mockImplementation(
      async (_sizes: number[], run: () => Promise<unknown>) => ({
        data: await run(),
      }),
    );
    storageMock.publish.mockImplementation(
      async (_namespace, _id, _sources, commit) => await commit(),
    );
    repositoryMock.create.mockResolvedValue({
      data: {
        id: "report-id",
      },
    });
  });

  it("applies shared capacity to anonymous report attachments before writing bytes or metadata", {
    tags: [
      "files",
    ],
  }, async () => {
    const error = CustomError.create({
      code: CustomError.codes.STORAGE,
      message: "Insufficient free disk space",
    });
    capacityWriteMock.mockResolvedValue({
      error,
    });
    const file = new File(
      [
        "original",
      ],
      "report.txt",
    );
    expect(
      await create(
        {
          actions: [],
          description: "Failure",
          route: "/en",
          screen: {
            devicePixelRatio: 1,
            height: 100,
            width: 100,
          },
        },
        [
          file,
        ],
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
    expect(storageMock.publish).not.toHaveBeenCalled();
    expect(repositoryMock.create).not.toHaveBeenCalled();
  });

  it("builds the database entity and delegates creation", async () => {
    const actions = [
      {
        baseSettings: '{"deleteRequiresPassword":false,"pinned":false}',
        createdAt: "2026-10-06T12:34:56.789Z",
        route: "/en",
        settings: "",
        target: "space.open",
        spaceType: "notes" as const,
      },
    ];

    const result = await create({
      actions,
      description: "Problem",
      route: "/en",
      screen: {
        devicePixelRatio: 2,
        height: 1080,
        width: 1920,
      },
    });

    const entity = repositoryMock.create.mock.calls[0]?.[0];
    expect(entity).toMatchObject({
      description: "Problem",
      devicePixelRatio: 2,
      route: "/en",
      screenHeight: 1080,
      screenWidth: 1920,
      value: JSON.stringify(actions),
    });
    expect(entity?.id).toMatch(UUID_V4_REGEX);
    expect(entity?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(result).toEqual({
      data: {
        id: "report-id",
      },
    });
  });
  it("publishes originals before committing the report and attachment metadata", {
    tags: [
      "files",
    ],
  }, async () => {
    const file = new File(
      [
        "evidence",
      ],
      "log.txt",
    );
    await create(
      {
        actions: [],
        description: "Problem",
        route: "/en",
        screen: {
          width: 1,
          height: 1,
          devicePixelRatio: 1,
        },
      },
      [
        file,
      ],
    );
    expect(storageMock.publish).toHaveBeenCalledWith(
      "errorReports",
      expect.stringMatching(UUID_V4_REGEX),
      [
        {
          id: expect.stringMatching(UUID_V4_REGEX),
          file,
        },
      ],
      expect.any(Function),
    );
    const [report, attachments] = repositoryMock.create.mock.calls[0] ?? [];
    expect(attachments).toEqual([
      {
        id: expect.stringMatching(UUID_V4_REGEX),
        mime: "application/octet-stream",
        name: "log.txt",
        size: 8,
        reportId: report.id,
        createdAt: report.createdAt,
      },
    ]);
  });
  it("propagates database failure through storage rollback and maps disk errors", {
    tags: [
      "files",
    ],
  }, async () => {
    const report = {
      actions: [],
      description: "Problem",
      route: "/en",
      screen: {
        width: 1,
        height: 1,
        devicePixelRatio: 1,
      },
    };
    const files = [
      new File(
        [
          "x",
        ],
        "a.txt",
      ),
    ];
    const error = {
      code: "retry",
      message: "Retry",
    };
    repositoryMock.create.mockResolvedValue({
      error,
    });
    expect(await create(report, files)).toEqual({
      error,
    });
    storageMock.publish.mockRejectedValue(new Error("Disk full"));
    expect(await create(report, files)).toEqual({
      error: {
        code: "fatal",
        message: "Failed to save report attachments",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith(expect.any(Error));
  });
});
