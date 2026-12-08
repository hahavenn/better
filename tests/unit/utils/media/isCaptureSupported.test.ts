/**
 * Browser capture capabilities.
 *
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import supported from "~~/app/utils/media/isCaptureSupported.js";

afterEach(() => vi.unstubAllGlobals());
function enable() {
  const acquire = vi.fn();
  vi.stubGlobal("navigator", {
    mediaDevices: {
      getUserMedia: acquire,
      getDisplayMedia: acquire,
    },
  });
  vi.stubGlobal("AudioContext", class {});
  vi.stubGlobal("AudioWorkletNode", class {});
  vi.stubGlobal(
    "MediaRecorder",
    class {
      static isTypeSupported() {
        return true;
      }
    },
  );
  class Canvas {
    captureStream() {
      return null;
    }
  }
  vi.stubGlobal("HTMLCanvasElement", Canvas);
  return acquire;
}
describe("capture support", () => {
  it("reports no capture on SSR", () => {
    vi.stubGlobal("navigator", undefined);
    for (const kind of [
      "photo",
      "audio",
      "video",
      "screen",
    ] as const) {
      expect(supported(kind)).toBe(false);
    }
  });
  it("checks capability without acquiring any devices", () => {
    const acquire = enable();
    for (const kind of [
      "photo",
      "audio",
      "video",
      "screen",
    ] as const) {
      expect(supported(kind)).toBe(true);
    }
    expect(acquire).not.toHaveBeenCalled();
  });
  it("keeps photo available when audio infrastructure is missing", () => {
    enable();
    vi.stubGlobal("AudioContext", undefined);
    expect(supported("photo")).toBe(true);
    expect(supported("audio")).toBe(false);
    expect(supported("video")).toBe(false);
  });
  it("requires a worklet for audio and a capture bridge for video", () => {
    enable();
    vi.stubGlobal("AudioWorkletNode", undefined);
    expect(supported("audio")).toBe(false);
    expect(supported("video")).toBe(true);
    vi.stubGlobal("HTMLCanvasElement", class {});
    expect(supported("video")).toBe(false);
  });
  it("requires display capture only for screen recordings", () => {
    enable();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: vi.fn(),
      },
    });
    expect(supported("video")).toBe(true);
    expect(supported("screen")).toBe(false);
  });
});
