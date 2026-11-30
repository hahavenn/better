/**
 * PCM capture data contracts.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("PCM worklet", () => {
  it("downmixes/clamps samples, meters every 150ms, flushes partial PCM before ack and stops", async () => {
    const messages: {
      buffer?: ArrayBuffer;
      peak?: number;
      flushed?: boolean;
    }[] = [];
    class Base {
      port = {
        onmessage: null as ((event: MessageEvent) => void) | null,
        postMessage: (value: (typeof messages)[number]) => messages.push(value),
      };
    }
    const register = vi.fn();
    vi.stubGlobal("AudioWorkletProcessor", Base);
    vi.stubGlobal("sampleRate", 20);
    vi.stubGlobal("registerProcessor", register);
    const Processor = (
      await import(
        "~~/app/utils/spaces/values/notes/recordings/pcmProcessor.js"
      )
    ).default;
    const processor = new Processor();
    expect(register).toHaveBeenCalledWith("note-pcm", Processor);
    expect(processor.process([])).toBe(true);
    processor.process([
      [
        new Float32Array([
          2,
          -2,
          0.5,
        ]),
        new Float32Array([
          2,
          -2,
          -0.5,
        ]),
      ],
    ]);
    expect(messages).toEqual([
      {
        peak: 1,
      },
    ]);
    processor.port.onmessage?.(
      new MessageEvent("message", {
        data: "flush",
      }),
    );
    const pcm = messages.find((message) => message.buffer)?.buffer;
    expect(
      pcm
        ? [
            ...new Int16Array(pcm),
          ]
        : null,
    ).toEqual([
      32_767,
      -32_768,
      0,
    ]);
    expect(messages.at(-1)).toEqual({
      flushed: true,
    });
    expect(
      processor.process([
        [
          new Float32Array([
            1,
          ]),
        ],
      ]),
    ).toBe(false);
  });

  it("emits one-second PCM blocks independently of level messages", async () => {
    const postMessage = vi.fn();
    vi.stubGlobal(
      "AudioWorkletProcessor",
      class {
        port = {
          onmessage: null,
          postMessage,
        };
      },
    );
    vi.stubGlobal("sampleRate", 100);
    vi.stubGlobal("registerProcessor", vi.fn());
    const Processor = (
      await import(
        "~~/app/utils/spaces/values/notes/recordings/pcmProcessor.js"
      )
    ).default;
    const processor = new Processor();
    processor.process([
      [
        new Float32Array(101).fill(0.25),
      ],
    ]);
    const payloads = postMessage.mock.calls.map(
      (call) =>
        call[0] as {
          buffer?: ArrayBuffer;
          peak?: number;
        },
    );
    expect(payloads.filter((value) => value.peak !== undefined)).toHaveLength(
      6,
    );
    expect(
      payloads
        .filter((value) => value.buffer)
        .map((value) => value.buffer?.byteLength),
    ).toEqual([
      200,
    ]);
  });
});
