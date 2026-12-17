/**
 * Camera acquisition, cancellation and late-result ownership.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Camera from "~/components/profile/ProfileAvatarCamera.vue";
import Capture from "~/components/shared/MediaCaptureDialog/MediaCaptureDialog.vue";

const acquire = vi.fn();
enableAutoUnmount(afterEach);
beforeEach(() => {
  acquire.mockReset();
  vi.stubGlobal(
    "navigator",
    new Proxy(navigator, {
      get: (target, key) =>
        key === "mediaDevices"
          ? {
              getUserMedia: acquire,
            }
          : Reflect.get(target, key),
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function source() {
  const track = Object.assign(new EventTarget(), {
    stop: vi.fn(),
    readyState: "live",
    getSettings: () => ({
      deviceId: "front",
    }),
  });
  const stream = {
    getTracks: () => [
      track,
    ],
    getVideoTracks: () => [
      track,
    ],
  } as unknown as MediaStream;
  return {
    track,
    stream,
  };
}
function mount() {
  return mountSuspended(Camera, {
    global: {
      stubs: {
        MediaCaptureDialog: true,
      },
    },
  });
}
describe("profile camera", () => {
  it("requests video only, changes camera and releases each owned source on closure", async () => {
    const first = source();
    const second = source();
    acquire
      .mockResolvedValueOnce(first.stream)
      .mockResolvedValueOnce(second.stream);
    const wrapper = await mount();
    await flushPromises();
    expect(acquire).toHaveBeenCalledWith({
      audio: false,
      video: {
        facingMode: "user",
      },
    });
    wrapper.getComponent(Capture).vm.$emit("cameraChange", "back");
    await flushPromises();
    expect(first.track.stop).toHaveBeenCalledOnce();
    expect(acquire).toHaveBeenLastCalledWith({
      audio: false,
      video: {
        deviceId: {
          exact: "back",
        },
      },
    });
    wrapper.getComponent(Capture).vm.$emit("requestClose");
    expect(second.track.stop).toHaveBeenCalledOnce();
    expect(wrapper.emitted("close")).toHaveLength(1);
  });
  it("stops permission results arriving after unmount without restoring a stream", async () => {
    const pending = Promise.withResolvers<MediaStream>();
    const late = source();
    acquire.mockReturnValue(pending.promise);
    const wrapper = await mount();
    wrapper.unmount();
    pending.resolve(late.stream);
    await flushPromises();
    expect(late.track.stop).toHaveBeenCalledOnce();
    expect(wrapper.emitted("photo")).toBeUndefined();
  });
  it("shows permission failures without emitting a replacement", async () => {
    acquire.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    const wrapper = await mount();
    await flushPromises();
    expect(wrapper.getComponent(Capture).props("issue")).toContain(
      "Camera access was denied",
    );
    expect(wrapper.emitted("photo")).toBeUndefined();
  });
  it("releases an interrupted source and does not leave capture enabled", async () => {
    const live = source();
    acquire.mockResolvedValue(live.stream);
    const wrapper = await mount();
    await flushPromises();
    live.track.dispatchEvent(new Event("ended"));
    await flushPromises();
    expect(live.track.stop).toHaveBeenCalledOnce();
    expect(wrapper.getComponent(Capture).props("stream")).toBeNull();
    expect(wrapper.getComponent(Capture).props("status")).toBe("requesting");
  });
  it.each([
    false,
    true,
  ])(
    "releases the encoded frame and suppresses a late result after cancel=%s",
    async (cancel) => {
      const live = source();
      acquire.mockResolvedValue(live.stream);
      const wrapper = await mount();
      await flushPromises();
      const video = document.createElement("video");
      Object.defineProperties(video, {
        videoWidth: {
          value: 640,
        },
        videoHeight: {
          value: 480,
        },
        readyState: {
          value: 2,
        },
        srcObject: {
          value: live.stream,
        },
      });
      const draw = vi.fn();
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
        drawImage: draw,
      } as unknown as CanvasRenderingContext2D);
      let complete: BlobCallback | undefined;
      let canvas: HTMLCanvasElement | undefined;
      vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
        function (this: HTMLCanvasElement, callback: BlobCallback) {
          complete = callback;
          canvas = this;
        },
      );
      wrapper.getComponent(Capture).vm.$emit("takePhoto", video);
      await flushPromises();
      expect(draw).toHaveBeenCalled();
      if (cancel) {
        wrapper.getComponent(Capture).vm.$emit("requestClose");
      }
      const photo = new Blob(
        [
          "png",
        ],
        {
          type: "image/png",
        },
      );
      complete?.(photo);
      await flushPromises();
      expect(live.track.stop).toHaveBeenCalledOnce();
      expect(canvas?.width).toBe(0);
      expect(canvas?.height).toBe(0);
      if (cancel) {
        expect(wrapper.emitted("photo")).toBeUndefined();
      } else {
        expect(wrapper.emitted("photo")).toEqual([
          [
            photo,
          ],
        ]);
      }
    },
  );
});
