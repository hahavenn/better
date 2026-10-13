import { beforeEach, describe, expect, it, vi } from "vitest";

const { dismissMock, showMock, useToastsStoreMock } = vi.hoisted(() => ({
  dismissMock: vi.fn(),
  showMock: vi.fn(),
  useToastsStoreMock: vi.fn(),
}));

vi.mock("~~/app/stores/toasts/index.ts", () => ({
  default: useToastsStoreMock,
}));

import useToast from "~~/app/composables/useToast.js";

describe("useToast", () => {
  beforeEach(() => {
    dismissMock.mockReset();
    showMock.mockReset();
    useToastsStoreMock.mockReturnValue({
      dismiss: dismissMock,
      show: showMock,
    });
  });

  it("delegates show and returns the created toast", () => {
    const data = {
      description: "Saved",
      type: "success" as const,
    };
    const toast = {
      ...data,
      duration: 8000,
      id: "1",
      title: null,
    };
    showMock.mockReturnValue(toast);

    expect(useToast().show(data)).toBe(toast);
    expect(showMock).toHaveBeenCalledWith(data);
  });

  it("returns null when the store suppresses a toast", () => {
    const data = {
      description: "Saved",
      type: "success" as const,
    };
    showMock.mockReturnValue(null);

    expect(useToast().show(data)).toBeNull();
    expect(showMock).toHaveBeenCalledWith(data);
  });

  it("delegates dismissal by id", () => {
    useToast().dismiss("toast-id");

    expect(dismissMock).toHaveBeenCalledWith("toast-id");
  });
});
