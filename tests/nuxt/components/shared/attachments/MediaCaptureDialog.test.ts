/**
 * Borrowed live media presentation.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import MediaCaptureDialog from "~/components/shared/MediaCaptureDialog/MediaCaptureDialog.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const __props = () => ({
  title: "Take a photo",
  kind: "photo" as const,
  status: "preparing" as const,
  stream: null,
  duration: 12,
  issue: null,
  microphone: false,
  sourceAudio: false,
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("shared capture screen", () => {
  it("has no photo timer and emits a borrowed video frame without owning its tracks", async () => {
    const stop = vi.fn();
    const stream = new MediaStream();
    vi.spyOn(stream, "getVideoTracks").mockReturnValue([
      {
        stop,
        getSettings: () => ({}),
      },
    ] as unknown as MediaStreamTrack[]);
    const wrapper = await mountSuspended(MediaCaptureDialog, {
      props: {
        ...__props(),
        stream,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    expect(wrapper.text()).not.toContain("0:12");
    const video = wrapper.get<HTMLVideoElement>("video").element;
    expect(video.srcObject).toBe(stream);
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Take photo")
      ?.trigger("click");
    expect(wrapper.emitted("takePhoto")).toEqual([
      [
        video,
      ],
    ]);
    await wrapper.get('button[aria-label="Close dialog"]').trigger("click");
    expect(wrapper.emitted("requestClose")).toHaveLength(1);
    wrapper.unmount();
    expect(video.srcObject).toBeNull();
    expect(stop).not.toHaveBeenCalled();
  });

  it("shows video duration, switches outlined pause/continue and emits finish", async () => {
    const wrapper = await mountSuspended(MediaCaptureDialog, {
      props: {
        ...__props(),
        kind: "video",
        status: "recording",
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    expect(wrapper.text()).toContain("0:12");
    const pause = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.text() === "Pause");
    expect(pause?.props("noBackground")).toBe(true);
    await pause?.trigger("click");
    expect(wrapper.emitted("pause")).toHaveLength(1);
    await wrapper.setProps({
      status: "paused",
    });
    const resume = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.text() === "Continue");
    expect(resume?.props("noBackground")).toBe(true);
    await resume?.trigger("click");
    expect(wrapper.emitted("resume")).toHaveLength(1);
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Finish")
      ?.trigger("click");
    expect(wrapper.emitted("finish")).toHaveLength(1);
    wrapper.unmount();
  });

  it("emits accepted camera and microphone preferences without acquiring devices", async () => {
    const acquire = vi.fn();
    vi.stubGlobal(
      "navigator",
      new Proxy(navigator, {
        get: (target, key) =>
          key === "mediaDevices"
            ? {
                getUserMedia: acquire,
                enumerateDevices: () =>
                  Promise.resolve([
                    {
                      kind: "videoinput",
                      deviceId: "a",
                      label: "Front",
                    },
                    {
                      kind: "videoinput",
                      deviceId: "b",
                      label: "Back",
                    },
                  ]),
              }
            : Reflect.get(target, key),
      }),
    );
    const stream = new MediaStream();
    vi.spyOn(stream, "getVideoTracks").mockReturnValue([
      {
        getSettings: () => ({
          deviceId: "a",
        }),
      },
    ] as unknown as MediaStreamTrack[]);
    const wrapper = await mountSuspended(MediaCaptureDialog, {
      props: {
        ...__props(),
        kind: "video",
        stream,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    await flushPromises();
    const camera = wrapper.getComponent(UiSelect);
    const [front, back] = camera.props("options");
    if (!(front && back)) {
      throw new Error("Missing camera options");
    }
    camera.vm.$emit("selected", front);
    camera.vm.$emit("selected", back);
    expect(wrapper.emitted("cameraChange")).toEqual([
      [
        "b",
      ],
    ]);
    const microphone = wrapper.getComponent(UiCheckbox);
    microphone.vm.$emit("update:modelValue", false);
    microphone.vm.$emit("update:modelValue", true);
    expect(wrapper.emitted("microphoneChange")).toEqual([
      [
        true,
      ],
    ]);
    await wrapper.setProps({
      status: "recording",
    });
    expect(camera.props("disabled")).toBe(true);
    camera.vm.$emit("selected", back);
    expect(wrapper.emitted("cameraChange")).toHaveLength(1);
    expect(wrapper.findComponent(UiCheckbox).exists()).toBe(false);
    expect(acquire).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("ignores obsolete camera enumeration after replacing the source", async () => {
    let finish: ((devices: MediaDeviceInfo[]) => void) | undefined;
    vi.stubGlobal(
      "navigator",
      new Proxy(navigator, {
        get: (target, key) =>
          key === "mediaDevices"
            ? {
                enumerateDevices: () =>
                  new Promise<MediaDeviceInfo[]>((resolve) => {
                    finish = resolve;
                  }),
              }
            : Reflect.get(target, key),
      }),
    );
    const stream = new MediaStream();
    const wrapper = await mountSuspended(MediaCaptureDialog, {
      props: {
        ...__props(),
        stream,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    await wrapper.setProps({
      stream: null,
    });
    finish?.([
      {
        kind: "videoinput",
        deviceId: "a",
      },
      {
        kind: "videoinput",
        deviceId: "b",
      },
    ] as MediaDeviceInfo[]);
    await flushPromises();
    expect(wrapper.findComponent(UiSelect).exists()).toBe(false);
    wrapper.unmount();
  });
});
