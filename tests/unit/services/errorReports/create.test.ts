import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import create from "~~/server/services/errorReports/__create.js";

const { repositoryMock } = vi.hoisted(() => ({
  repositoryMock: {
    create: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/errorReports/index.js", () => ({
  default: repositoryMock,
}));

describe("error reports service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repositoryMock.create.mockResolvedValue({
      data: {
        id: "report-id",
      },
    });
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
});
