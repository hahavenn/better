/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import useErrorReportDraft from "~/composables/useErrorReportDraft.js";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  toast: vi.fn(),
  logger: {
    enabled: true,
  },
}));
vi.mock("#imports", async () => {
  const vue = await import("vue");
  return {
    shallowRef: vue.shallowRef,
    useRoute: () => ({
      path: "/en",
    }),
    useI18n: () => ({
      t: (key: string) => key,
    }),
  };
});
vi.mock("~/stores/actionLogger/index.ts", () => ({
  default: () => ({
    get enabled() {
      return mocks.logger.enabled;
    },
    actions: [],
  }),
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => mocks.request,
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: mocks.toast,
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.logger.enabled = true;
  vi.stubGlobal("window", {
    devicePixelRatio: 2,
    screen: {
      height: 1080,
      width: 1920,
    },
  });
  mocks.request.mockResolvedValue({
    ok: true,
    data: {
      id: "report",
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("report draft lifetime", () => {
  it("blocks new submissions while disabled, retains the draft and resumes after enabling", async () => {
    const draft = useErrorReportDraft(shallowRef("Keep text"));
    mocks.logger.enabled = false;
    expect(await draft.submit()).toBe(false);
    expect(draft.description.value).toBe("Keep text");
    expect(draft.isSubmitting.value).toBe(false);
    expect(mocks.request).not.toHaveBeenCalled();
    mocks.logger.enabled = true;
    expect(await draft.submit()).toBe(true);
  });
  it("sends multipart diagnostics and bytes, then clears accepted input", {
    tags: [
      "files",
    ],
  }, async () => {
    const close = vi.fn();
    const draft = useErrorReportDraft(shallowRef("  Keep evidence  "), close);
    draft.type.value = "suggestion";
    const file = new File(
      [
        "details",
      ],
      "log.txt",
      {
        type: "text/plain",
      },
    );
    draft.files.value = [
      file,
    ];
    expect(await draft.submit()).toBe(true);
    const [url, options] = mocks.request.mock.calls[0] ?? [];
    expect(url).toBe("/api/error-reports");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body.get("report"))).toEqual({
      actions: [],
      description: "Keep evidence",
      type: "suggestion",
      route: "/en",
      screen: {
        width: 1920,
        height: 1080,
        devicePixelRatio: 2,
      },
    });
    expect(options.body.getAll("files")).toEqual([
      file,
    ]);
    expect(draft.description.value).toBe("");
    expect(draft.type.value).toBe("error");
    expect(draft.files.value).toEqual([]);
    expect(draft.isSubmitting.value).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
    expect(mocks.toast).toHaveBeenCalledWith({
      description: "errorReport.sent",
      type: "success",
    });
  });
  it.each([
    0,
    400,
    413,
    500,
    503,
  ])(
    "keeps the original draft after HTTP %s and allows a successful retry",
    {
      tags: [
        "files",
      ],
    },
    async (code) => {
      const close = vi.fn();
      const draft = useErrorReportDraft(shallowRef(" Keep text "), close);
      const files = [
        new File(
          [
            "evidence",
          ],
          "log.txt",
        ),
      ];
      draft.files.value = files;
      mocks.request.mockResolvedValueOnce({
        ok: false,
        error: {
          code,
          message: null,
        },
      });
      expect(await draft.submit()).toBe(false);
      expect(draft.description.value).toBe(" Keep text ");
      expect(draft.files.value).toBe(files);
      expect(draft.isSubmitting.value).toBe(false);
      expect(close).not.toHaveBeenCalled();
      expect(mocks.toast).not.toHaveBeenCalled();
      expect(await draft.submit()).toBe(true);
      expect(draft.files.value).toEqual([]);
    },
  );
  it("keeps one request pending independently of any form instance", async () => {
    const deferred = Promise.withResolvers<{
      ok: true;
      data: {
        id: string;
      };
    }>();
    mocks.request.mockReturnValue(deferred.promise);
    const draft = useErrorReportDraft(shallowRef("Problem"));
    const first = draft.submit();
    expect(draft.isSubmitting.value).toBe(true);
    expect(await draft.submit()).toBe(false);
    expect(mocks.request).toHaveBeenCalledTimes(1);
    mocks.logger.enabled = false;
    expect(await draft.submit()).toBe(false);
    deferred.resolve({
      ok: true,
      data: {
        id: "report",
      },
    });
    expect(await first).toBe(true);
    expect(draft.isSubmitting.value).toBe(false);
  });
  it("rejects empty descriptions and never shares draft data across owners", {
    tags: [
      "files",
    ],
  }, async () => {
    const first = useErrorReportDraft();
    const second = useErrorReportDraft();
    first.files.value = [
      new File([], "empty.log"),
    ];
    first.description.value = " ";
    expect(await first.submit()).toBe(false);
    expect(second.files.value).toEqual([]);
    expect(second.description.value).toBe("");
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
