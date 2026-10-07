import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";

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

describe("ErrorReportForm", () => {
  it("submits screen information and reports success", async () => {
    requestMock.mockResolvedValue({
      data: {
        id: "report-id",
      },
      ok: true,
    });
    const wrapper = await mountSuspended(ErrorReportForm);

    const textarea = wrapper.get("textarea");
    expect(textarea.attributes("aria-label")).not.toBe("");
    expect(textarea.attributes("rows")).toBe("5");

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
    expect(wrapper.emitted("success")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toContainEqual([
      "",
    ]);
  });

  it("keeps the description available after a failed request", async () => {
    requestMock.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(ErrorReportForm);

    const textarea = wrapper.get("textarea");
    await textarea.setValue("Keep this text");
    await wrapper.get("form").trigger("submit");

    expect(textarea.element.value).toBe("Keep this text");
    expect(wrapper.emitted("success")).toBeUndefined();
  });
});
