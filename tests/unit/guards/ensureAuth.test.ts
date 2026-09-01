import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureAuth from "~~/server/guards/ensureAuth.js";

const { createErrorMock, getUserSessionMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  getUserSessionMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
  getUserSession: getUserSessionMock,
}));

type Event = Parameters<typeof ensureAuth>[0];

describe("ensureAuth", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns userId for authenticated user session", async () => {
    getUserSessionMock.mockResolvedValue({
      user: {
        id: "user-id",
      },
    });

    const result = await ensureAuth(event);

    expect(result).toBe("user-id");
    expect(getUserSessionMock).toHaveBeenCalledWith(event);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 401 when session has no user", async () => {
    getUserSessionMock.mockResolvedValue({
      user: null,
    });

    await expect(ensureAuth(event)).rejects.toEqual({
      status: 401,
      statusText: "Unauthorized",
    });
    expect(createErrorMock).toHaveBeenCalledWith({
      status: 401,
      statusText: "Unauthorized",
    });
  });

  it("throws 401 when session is empty", async () => {
    getUserSessionMock.mockResolvedValue({});

    await expect(ensureAuth(event)).rejects.toEqual({
      status: 401,
      statusText: "Unauthorized",
    });
  });
});
