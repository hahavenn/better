import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import ErrorReportDropdown from "~/components/errorReports/ErrorReportDropdown.vue";

const { requestMock, toastShowMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
  toastShowMock: vi.fn(),
}));

vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    dismiss: vi.fn(),
    show: toastShowMock,
  }),
}));

describe("ErrorReportDropdown", () => {
  it("opens an accessible form and submits screen information", async () => {
    requestMock.mockResolvedValue({
      data: {
        id: "report-id",
      },
      ok: true,
    });
    const wrapper = await mountSuspended(ErrorReportDropdown);

    await wrapper.get("button").trigger("click");
    const textarea = wrapper.get("textarea");
    expect(textarea.attributes("aria-label")).not.toBe("");

    await textarea.setValue("Something went wrong");
    await wrapper.get("form").trigger("submit");

    expect(requestMock).toHaveBeenCalledWith(
      "/api/error-reports",
      expect.objectContaining({
        body: expect.objectContaining({
          actions: [],
          description: "Something went wrong",
          route: expect.any(String),
          screen: {
            devicePixelRatio: expect.any(Number),
            height: expect.any(Number),
            width: expect.any(Number),
          },
        }),
        method: "POST",
      }),
    );
    expect(toastShowMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
  });

  it("keeps the description available after a failed request", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(ErrorReportDropdown);

    await wrapper.get("button").trigger("click");
    const textarea = wrapper.get("textarea");
    await textarea.setValue("Keep this text");
    await wrapper.get("form").trigger("submit");

    expect(textarea.element.value).toBe("Keep this text");
    expect(wrapper.find("form").exists()).toBe(true);
  });
});
