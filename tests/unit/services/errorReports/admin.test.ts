/**
 * Feedback administration services.
 *
 * @module-tag admin
 * @module-tag error-reports
 */
import { beforeEach, expect, it, vi } from "vitest";

import service from "~~/server/services/errorReports/index.js";

const mocks = vi.hoisted(() => ({
  repository: {
    change: vi.fn(),
    detail: vi.fn(),
    list: vi.fn(),
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
    remove: vi.fn(),
    attachment: vi.fn(),
  },
  storage: {
    remove: vi.fn(),
    open: vi.fn(),
  },
}));
vi.mock("#imports", () => ({
  logger: vi.fn(),
}));
vi.mock("~~/server/repositories/errorReports/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: mocks.storage,
}));
vi.mock("~~/server/services/storage/index.js", () => ({
  default: {
    write: vi.fn(),
  },
}));
beforeEach(() => vi.resetAllMocks());

it("delegates validated metadata and settings to the repository", async () => {
  const { repository } = mocks;
  const inputs = {
    change: {
      id: "id",
      previous: "new",
      status: "resolved",
    },
    detail: {
      id: "id",
    },
    list: {
      page: 2,
    },
    getSettings: false,
    updateSettings: {
      enabled: true,
    },
  } as const;
  const failure = {
    error: {
      message: "unavailable",
    },
  };
  repository.change.mockResolvedValue(failure);
  expect(await service.change(inputs.change)).toBe(failure);
  expect(repository.change).toHaveBeenCalledWith(inputs.change);
  repository.detail.mockResolvedValue(failure);
  expect(await service.detail(inputs.detail)).toBe(failure);
  expect(repository.detail).toHaveBeenCalledWith(inputs.detail);
  repository.list.mockResolvedValue(failure);
  expect(await service.list(inputs.list)).toBe(failure);
  expect(repository.list).toHaveBeenCalledWith(inputs.list);
  repository.getSettings.mockResolvedValue(failure);
  expect(await service.getSettings(inputs.getSettings)).toBe(failure);
  expect(repository.getSettings).toHaveBeenCalledWith(inputs.getSettings);
  repository.updateSettings.mockResolvedValue(failure);
  expect(await service.updateSettings(inputs.updateSettings)).toBe(failure);
  expect(repository.updateSettings).toHaveBeenCalledWith(inputs.updateSettings);
});
it("checks metadata before opening the exact private original", {
  tags: [
    "files",
  ],
}, async () => {
  const input = {
    id: "report",
    attachmentId: "file",
  };
  const failure = {
    error: {
      message: "missing",
    },
  };
  mocks.repository.attachment
    .mockResolvedValueOnce(failure)
    .mockResolvedValueOnce({
      data: {
        id: "file",
        size: 7,
        name: "name",
        mime: "image/png",
      },
    });
  expect(await service.attachment(input)).toBe(failure);
  expect(mocks.storage.open).not.toHaveBeenCalled();
  mocks.storage.open.mockResolvedValue({
    createReadStream: () => "stream",
  });
  expect((await service.attachment(input)).data).toEqual({
    stream: "stream",
    name: "name",
    mime: "image/png",
  });
  expect(mocks.storage.open).toHaveBeenCalledWith(
    "errorReports",
    "report",
    "file",
    7,
  );
});
it("never deletes originals after persistence failure and flags deferred cleanup", {
  tags: [
    "files",
  ],
}, async () => {
  const failure = {
    error: {
      message: "database",
    },
  };
  mocks.repository.remove.mockResolvedValueOnce(failure).mockResolvedValue({
    data: {},
  });
  const input = {
    id: "report",
  };
  expect(await service.remove(input)).toBe(failure);
  expect(mocks.storage.remove).not.toHaveBeenCalled();
  mocks.storage.remove.mockRejectedValueOnce(new Error("Cannot remove file"));
  expect(await service.remove(input)).toEqual({
    data: {
      cleanupPending: true,
    },
  });
  expect(mocks.storage.remove).toHaveBeenCalledWith("errorReports", "report");
  expect(await service.remove(input)).toEqual({
    data: {
      cleanupPending: false,
    },
  });
});
