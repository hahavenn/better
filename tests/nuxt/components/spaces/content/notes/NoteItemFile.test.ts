import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import NoteItemFile from "~/components/spaces/content/notes/NoteItemFile.vue";
import UiAudioPlayer from "~/components/ui/AudioPlayer/UiAudioPlayer.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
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
    "shows the photo placeholder while preparing a %s preview",
    async (type) => {
      let release: ((value: string) => void) | undefined;
      mocks.get.mockImplementation(
        () =>
          new Promise((resolve) => {
            release = resolve;
          }),
      );
      const wrapper = await mountSuspended(NoteItemFile, {
        props: {
          file: createBaseData({
            name: "original",
            size: 1500,
          }),
          type,
        },
      });
      mocks.intersection?.([
        {
          isIntersecting: true,
        },
      ]);
      await flushPromises();
      expect(wrapper.text()).toContain("Preparing preview");
      expect(
        wrapper
          .findAllComponents(UiIcon)
          .some((icon) => icon.props("icon") === "photo"),
      ).toBe(true);
      expect(wrapper.text()).toContain("original");
      expect(wrapper.text()).toContain("1.5 kB");
      release?.("blob:preview");
      await flushPromises();
      expect(wrapper.find("img").attributes("src")).toBe("blob:preview");
      expect(wrapper.text()).not.toContain("Preparing preview");
      await wrapper.find("img").trigger("load");
      expect(wrapper.emitted("resize")).toHaveLength(1);
      wrapper.unmount();
    },
  );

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
    release?.({
      ok: true,
      data: null,
    });
    await flushPromises();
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
