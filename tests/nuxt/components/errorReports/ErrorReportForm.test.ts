/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import type { VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useActionLoggerStore from "~/stores/actionLogger/index.js";

import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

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

let wrapper: VueWrapper;
beforeEach(() => {
  vi.resetAllMocks();
  useActionLoggerStore().enable();
  requestMock.mockResolvedValue({
    ok: true,
    data: {
      id: "report",
    },
  });
});
afterEach(() => wrapper?.unmount());

async function select(files: File[]) {
  const input = wrapper.get('input[type="file"]');
  Object.defineProperty(input.element, "files", {
    configurable: true,
    value: files,
  });
  await input.trigger("change");
}

describe("ErrorReportForm", () => {
  it("submits accessible description and multipart screen diagnostics", async () => {
    wrapper = await mountSuspended(ErrorReportForm);
    const textarea = wrapper.get("textarea");
    expect(textarea.attributes("aria-label")).not.toBe("");
    expect(textarea.attributes("rows")).toBe("5");
    await textarea.setValue("Something went wrong");
    await wrapper.get("form").trigger("submit");
    const [url, options] = requestMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/error-reports");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body.get("report"))).toEqual({
      actions: [],
      description: "Something went wrong",
      type: "error",
      route: expect.any(String),
      screen: {
        devicePixelRatio: expect.any(Number),
        height: expect.any(Number),
        width: expect.any(Number),
      },
    });
    expect(toastShowMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(wrapper.emitted("success")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toContainEqual([
      "",
    ]);
  });
  it("adds files over multiple selections and removes a file without losing the others", {
    tags: [
      "files",
    ],
  }, async () => {
    wrapper = await mountSuspended(ErrorReportForm, {
      attachTo: document.body,
    });
    await select([
      new File(
        [
          "first",
        ],
        "first.txt",
      ),
    ]);
    await select([
      new File(
        [
          "second",
        ],
        "second.txt",
      ),
    ]);
    expect(wrapper.findAll("li")).toHaveLength(2);
    expect(wrapper.text()).toContain("first.txt");
    await wrapper.get('[aria-label="Remove first.txt"]').trigger("click");
    expect(wrapper.findAll("li")).toHaveLength(1);
    expect(wrapper.text()).toContain("second.txt");
    expect(document.activeElement?.getAttribute("data-action-log")).toBe(
      "errorReport.attachments.select",
    );
  });
  it("rejects an invalid new batch while preserving accepted files and description", {
    tags: [
      "files",
    ],
  }, async () => {
    wrapper = await mountSuspended(ErrorReportForm);
    await wrapper.get("textarea").setValue("Keep text");
    await select([
      new File(
        [
          "accepted",
        ],
        "accepted.txt",
      ),
    ]);
    await select(
      Array.from(
        {
          length: 10,
        },
        () => new File([], "extra.txt"),
      ),
    );
    expect(wrapper.get('[role="alert"]').text()).toContain("10");
    expect(wrapper.findAll("li")).toHaveLength(1);
    const large = new File([], "large.txt");
    Object.defineProperty(large, "size", {
      value: 20_000_001,
    });
    await select([
      large,
    ]);
    expect(wrapper.get('[role="alert"]').text()).toContain("20");
    expect(wrapper.findAll("li")).toHaveLength(1);
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "Keep text",
    );
  });
  it("keeps description and files after failure, then clears them after successful retry", {
    tags: [
      "files",
    ],
  }, async () => {
    requestMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        message: null,
      },
    });
    wrapper = await mountSuspended(ErrorReportForm);
    await wrapper.get("textarea").setValue("Keep this text");
    await select([
      new File(
        [
          "details",
        ],
        "log.txt",
      ),
    ]);
    await wrapper.get("form").trigger("submit");
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "Keep this text",
    );
    expect(wrapper.text()).toContain("log.txt");
    expect(wrapper.emitted("success")).toBeUndefined();
    await wrapper.get("form").trigger("submit");
    expect(requestMock.mock.calls[1]?.[1].body.getAll("files")).toHaveLength(1);
    expect(wrapper.findAll("li")).toHaveLength(0);
    expect(wrapper.emitted("success")).toHaveLength(1);
  });
  it("disables edits and prevents duplicate submit while awaiting the server", async () => {
    const deferred = Promise.withResolvers<{
      ok: true;
      data: {
        id: string;
      };
    }>();
    requestMock.mockReturnValue(deferred.promise);
    wrapper = await mountSuspended(ErrorReportForm);
    await wrapper.get("textarea").setValue("Problem");
    await select([
      new File([], "log.txt"),
    ]);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.get("textarea").attributes("disabled")).toBeDefined();
    expect(
      wrapper.get('input[type="file"]').attributes("disabled"),
    ).toBeDefined();
    expect(
      wrapper
        .get('[data-action-log="errorReport.attachments.remove"]')
        .attributes("disabled"),
    ).toBeDefined();
    await wrapper.get("form").trigger("submit");
    expect(requestMock).toHaveBeenCalledTimes(1);
    deferred.resolve({
      ok: true,
      data: {
        id: "report",
      },
    });
    await vi.waitFor(() => expect(wrapper.emitted("success")).toHaveLength(1));
  });
  it("keeps attachment selection transparent and removal unaccented", {
    tags: [
      "files",
    ],
  }, async () => {
    const theme = themePalette("blue");
    wrapper = await mountSuspended(ErrorReportForm, {
      global: {
        provide: theme.provide,
      },
    });
    await select([
      new File(
        [
          "data",
        ],
        "report.txt",
      ),
    ]);
    const buttons = wrapper.findAllComponents(UiButton);
    const selectButton = buttons.find(
      (button) =>
        button.attributes("data-action-log") ===
        "errorReport.attachments.select",
    );
    const remove = buttons.find(
      (button) =>
        button.attributes("data-action-log") ===
        "errorReport.attachments.remove",
    );
    expect(selectButton?.props()).toMatchObject({
      useThematicPalette: true,
      noBackground: true,
    });
    expect(remove?.props()).toMatchObject({
      palette: "neutral",
      useThematicPalette: false,
    });
    expect(wrapper.getComponent(UiTextArea).props("useThematicPalette")).toBe(
      true,
    );
    expect(requestMock).not.toHaveBeenCalled();
  });
});
