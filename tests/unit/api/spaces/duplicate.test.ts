/**
 * Duplicate route dispatch and HTTP errors.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

const { authMock, duplicateMock, idMock, ownershipMock, statusMock } =
  vi.hoisted(() => ({
    authMock: vi.fn(),
    duplicateMock: vi.fn(),
    idMock: vi.fn(),
    ownershipMock: vi.fn(),
    statusMock: vi.fn(),
  }));

vi.mock("#imports", () => ({
  createError: (data: { status: number; statusText: string }) =>
    Object.assign(new Error(data.statusText), data),
  defineEventHandler: (options: { handler: (event: unknown) => unknown }) =>
    options.handler,
  defineRouteMeta: vi.fn(),
  setResponseStatus: statusMock,
}));
vi.mock("~~/server/guards/ensureAuth.js", () => ({
  default: authMock,
}));
vi.mock("~~/server/guards/ensureCorrectSpaceId.js", () => ({
  default: idMock,
}));
vi.mock("~~/server/guards/ensureUserOwnSpace.js", () => ({
  default: ownershipMock,
}));
vi.mock("~~/server/services/spaces/index.js", () => ({
  default: {
    duplicate: duplicateMock,
  },
}));

import handler from "~~/server/api/spaces/[spaceId]/duplicate/index.post.js";

describe("duplicate route", () => {
  const event = {} as Parameters<typeof handler>[0];

  beforeEach(() => {
    vi.resetAllMocks();
    authMock.mockResolvedValue("user-id");
    idMock.mockReturnValue("space-id");
    ownershipMock.mockResolvedValue(undefined);
    duplicateMock.mockResolvedValue({
      data: {
        id: "copy-id",
      },
    });
  });

  it("checks authentication, the route id and ownership before dispatch", async () => {
    const data = {
      id: "copy-id",
    };
    duplicateMock.mockResolvedValue({
      data,
    });

    expect(await handler(event)).toBe(data);
    expect(authMock).toHaveBeenCalledWith(event);
    expect(idMock).toHaveBeenCalledWith(event);
    expect(ownershipMock).toHaveBeenCalledWith("user-id", "space-id");
    expect(duplicateMock).toHaveBeenCalledWith("space-id");
    expect(authMock.mock.invocationCallOrder[0]).toBeLessThan(
      idMock.mock.invocationCallOrder[0] ?? 0,
    );
    expect(idMock.mock.invocationCallOrder[0]).toBeLessThan(
      ownershipMock.mock.invocationCallOrder[0] ?? 0,
    );
    expect(ownershipMock.mock.invocationCallOrder[0]).toBeLessThan(
      duplicateMock.mock.invocationCallOrder[0] ?? 0,
    );
    expect(statusMock).toHaveBeenCalledWith(event, 201);
  });

  it("does not reveal capability information before authentication", async () => {
    const error = {
      status: 401,
    };
    authMock.mockRejectedValue(error);
    await expect(handler(event)).rejects.toBe(error);
    expect(idMock).not.toHaveBeenCalled();
    expect(ownershipMock).not.toHaveBeenCalled();
    expect(duplicateMock).not.toHaveBeenCalled();
  });

  it("does not dispatch an invalid route id", async () => {
    const error = {
      status: 400,
    };
    idMock.mockImplementation(() => {
      throw error;
    });
    await expect(handler(event)).rejects.toBe(error);
    expect(ownershipMock).not.toHaveBeenCalled();
    expect(duplicateMock).not.toHaveBeenCalled();
  });

  it("does not reveal capability information for an unowned space", async () => {
    const error = {
      status: 404,
    };
    ownershipMock.mockRejectedValue(error);
    await expect(handler(event)).rejects.toBe(error);
    expect(duplicateMock).not.toHaveBeenCalled();
    expect(statusMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      CustomError.codes.UNSUPPORTED,
      422,
    ],
    [
      CustomError.codes.FATAL,
      500,
    ],
    [
      CustomError.codes.RETRY,
      503,
    ],
    [
      CustomError.codes.STORAGE,
      507,
    ],
  ] as const)(
    "maps %s to HTTP %s without returning a success",
    async (code, status) => {
      duplicateMock.mockResolvedValue({
        error: {
          code,
          message: "Safe operation error",
        },
      });
      await expect(handler(event)).rejects.toMatchObject({
        status,
        statusText: "Safe operation error",
      });
      expect(statusMock).not.toHaveBeenCalled();
    },
  );
});
