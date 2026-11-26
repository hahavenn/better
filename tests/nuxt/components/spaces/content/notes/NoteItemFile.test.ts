/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import NoteItemFile from "~/components/spaces/content/notes/NoteItemFile.vue";
import UiAudioPlayer from "~/components/ui/AudioPlayer/UiAudioPlayer.vue";
import UiMediaPreview from "~/components/ui/MediaPreview/UiMediaPreview.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  request: vi.fn(),
  intersection: null as
    | ((
        entries: {
          isIntersecting: boolean;
        }[],
      ) => void)
    | null,
}));
mockNuxtImport(
  "useIntersectionObserver",
  () => (_target: unknown, callback: typeof mocks.intersection) => {
    mocks.intersection = callback;
    return {
      stop: vi.fn(),
    };
  },
);
vi.mock("~/stores/previews/index.js", () => ({
  default: () => ({
    get: mocks.get,
  }),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.intersection = null;
  mocks.get.mockResolvedValue(null);
  mocks.request.mockResolvedValue({
    ok: true,
    data: null,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("NoteItemFile", () => {
  it.each([
    "image",
    "video",
  ] as const)(
    "connects a visible %s to the preview card and forwards its resize event",
    async (type) => {
      let release: ((value: string) => void) | undefined;
      mocks.get.mockImplementation(
        () =>
          new Promise((resolve) => {
            release = resolve;
          }),
      );
      const file = createBaseData({
        name: "original",
        size: 1500,
      });
      const wrapper = await mountSuspended(NoteItemFile, {
        props: {
          file,
          type,
        },
      });
      const preview = wrapper.getComponent(UiMediaPreview);
      expect(preview.props("label")).toBe("Open original");
      expect(preview.props("src")).toBeNull();
      expect(mocks.get).not.toHaveBeenCalled();
      mocks.intersection?.([
        {
          isIntersecting: true,
        },
      ]);
      await flushPromises();
      expect(mocks.get).toHaveBeenCalledWith(
        file,
        type,
        expect.any(Function),
        expect.any(AbortSignal),
      );
      expect(preview.props("isLoading")).toBe(true);
      expect(wrapper.text()).toContain("original");
      expect(wrapper.text()).toContain("1.5 kB");
      release?.("blob:preview");
      await flushPromises();
      expect(preview.props("src")).toBe("blob:preview");
      expect(preview.props("isLoading")).toBe(false);
      preview.vm.$emit("resize");
      expect(wrapper.emitted("resize")).toHaveLength(1);
      wrapper.unmount();
    },
  );

  it("deduplicates visible requests and withdraws eligibility offscreen or after unmount", async () => {
    let release: ((value: string | null) => void) | undefined;
    const pending = new Promise<string | null>((resolve) => {
      release = resolve;
    });
    mocks.get.mockReturnValue(pending);
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type: "image",
      },
    });
    const preview = wrapper.getComponent(UiMediaPreview);
    preview.vm.$emit("visibilityChange", false);
    expect(mocks.get).not.toHaveBeenCalled();
    preview.vm.$emit("visibilityChange", true);
    preview.vm.$emit("visibilityChange", true);
    expect(mocks.get).toHaveBeenCalledOnce();
    const isVisible = mocks.get.mock.calls[0]?.[2] as () => boolean;
    expect(isVisible()).toBe(true);
    const firstSignal = mocks.get.mock.calls[0]?.[3] as AbortSignal;
    expect(firstSignal.aborted).toBe(false);
    preview.vm.$emit("visibilityChange", false);
    expect(firstSignal.aborted).toBe(true);
    expect(isVisible()).toBe(false);
    preview.vm.$emit("visibilityChange", true);
    expect(mocks.get).toHaveBeenCalledTimes(2);
    expect(isVisible()).toBe(true);
    const secondSignal = mocks.get.mock.calls[1]?.[3] as AbortSignal;
    expect(secondSignal.aborted).toBe(false);
    wrapper.unmount();
    expect(secondSignal.aborted).toBe(true);
    expect(isVisible()).toBe(false);
    release?.("blob:late");
    await flushPromises();
  });

  it("ignores an abandoned preview result after a new visibility lease starts", async () => {
    let release: ((value: string) => void) | undefined;
    mocks.get
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = resolve;
          }),
      )
      .mockReturnValueOnce(new Promise(() => undefined));
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type: "image",
      },
    });
    const preview = wrapper.getComponent(UiMediaPreview);
    preview.vm.$emit("visibilityChange", true);
    preview.vm.$emit("visibilityChange", false);
    preview.vm.$emit("visibilityChange", true);
    release?.("blob:obsolete");
    await flushPromises();
    expect(preview.props("src")).toBeNull();
    expect(preview.props("isLoading")).toBe(true);
    wrapper.unmount();
  });

  it("ignores an access check that succeeds after the owning item is removed", async () => {
    let release: ((value: { ok: true; data: null }) => void) | undefined;
    mocks.request.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type: "image",
      },
    });
    await wrapper
      .get('[data-action-log="noteItem.media.open"]')
      .trigger("click");
    expect(mocks.request).toHaveBeenCalledOnce();
    wrapper.unmount();
    release?.({
      ok: true,
      data: null,
    });
    await flushPromises();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("opens media only after a successful access check and blocks duplicate requests", async () => {
    let release: ((value: unknown) => void) | undefined;
    mocks.request.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type: "image",
      },
    });
    const button = wrapper.get('[data-action-log="noteItem.media.open"]');
    await button.trigger("click");
    await button.trigger("click");
    expect(mocks.request).toHaveBeenCalledOnce();
    expect(button.attributes("aria-busy")).toBe("true");
    expect((button.element as HTMLButtonElement).disabled).toBe(true);
    release?.({
      ok: true,
      data: null,
    });
    await flushPromises();
    expect((button.element as HTMLButtonElement).disabled).toBe(false);
    expect(wrapper.findComponent(UiMediaPreviewDialog).exists()).toBe(true);
    expect(
      document.body
        .querySelector('[data-action-log="noteItem.download"]')
        ?.getAttribute("href"),
    ).toContain("download=1");
    wrapper.unmount();
  });

  it("retains the fallback when preview generation or original access fails", async () => {
    mocks.request.mockResolvedValue({
      ok: false,
      error: {
        code: 404,
      },
    });
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type: "video",
      },
    });
    mocks.intersection?.([
      {
        isIntersecting: true,
      },
    ]);
    await flushPromises();
    await wrapper
      .get('[data-action-log="noteItem.media.open"]')
      .trigger("click");
    await flushPromises();
    expect(wrapper.findComponent(UiMediaPreviewDialog).exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
    wrapper.unmount();
  });

  it.each([
    "pdf",
    "file",
  ] as const)("uses the expected native link for %s", async (type) => {
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file: createBaseData(),
        type,
      },
    });
    const link = wrapper.get("a");
    expect(link.attributes("target")).toBe(
      type === "pdf" ? "_blank" : undefined,
    );
    expect(link.attributes("href")?.includes("download=1")).toBe(
      type === "file",
    );
    wrapper.unmount();
  });

  it("connects the audio player to the protected original and feature-owned action logging", async () => {
    const add = vi.fn();
    vi.stubGlobal("betterActionLogger", {
      add,
    });
    const file = createBaseData({
      name: "recording.wav",
    });
    const wrapper = await mountSuspended(NoteItemFile, {
      props: {
        file,
        type: "audio",
      },
      global: {
        stubs: {
          UiAudioPlayer: true,
        },
      },
    });
    const player = wrapper.getComponent(UiAudioPlayer);
    expect(player.props()).toEqual({
      src: `/api/files/${file.id}`,
      label: "Play audio recording.wav",
    });
    for (const event of [
      "play",
      "pause",
      "seek",
      "rateChange",
    ] as const) {
      player.vm.$emit(event);
    }
    expect(add.mock.calls).toEqual([
      [
        "noteItem.audio.play",
      ],
      [
        "noteItem.audio.pause",
      ],
      [
        "noteItem.audio.seek",
      ],
      [
        "noteItem.audio.rate.change",
      ],
    ]);
    expect(wrapper.text()).toContain("recording.wav");
    wrapper.unmount();
  });
});
