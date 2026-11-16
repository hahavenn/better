/**
 * Tests for files.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import UiAudioPlayer from "~/components/ui/AudioPlayer/UiAudioPlayer.vue";

const wrappers: VueWrapper[] = [];

async function __mount(src = "/first.wav") {
  const wrapper = await mountSuspended(UiAudioPlayer, {
    attachTo: document.body,
    props: {
      src,
      label: "Meeting recording",
    },
  });
  wrappers.push(wrapper);
  return wrapper;
}

function __setPaused(audio: HTMLMediaElement, paused: boolean) {
  Object.defineProperty(audio, "paused", {
    configurable: true,
    value: paused,
  });
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    __setPaused(this, false);
    this.dispatchEvent(new Event("play"));
    this.dispatchEvent(new Event("playing"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    __setPaused(this, true);
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(
    () => undefined,
  );
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) {
    wrapper.unmount();
  }
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("UiAudioPlayer", () => {
  it("names the player and seek control without loading audio or exposing browser controls", async () => {
    const wrapper = await __mount();
    expect(wrapper.get("fieldset").attributes("aria-label")).toBe(
      "Meeting recording",
    );
    expect(wrapper.get("audio").attributes()).toMatchObject({
      src: "/first.wav",
      preload: "none",
      hidden: "",
    });
    expect(wrapper.get("audio").attributes()).not.toHaveProperty("controls");
    const seek = wrapper.get('input[type="range"]');
    expect(wrapper.get("label").attributes("for")).toBe(seek.attributes("id"));
    expect(seek.attributes()).toHaveProperty("disabled");
    expect(wrapper.text()).toContain("0:00 / --:--");
    expect(wrapper.find('[role="combobox"]').exists()).toBe(false);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.load).not.toHaveBeenCalled();
  });

  it("blocks duplicate starts, announces loading and reports accepted play/pause actions", async () => {
    const pending = Promise.withResolvers<void>();
    vi.mocked(HTMLMediaElement.prototype.play).mockReturnValueOnce(
      pending.promise,
    );
    const wrapper = await __mount();
    const play = wrapper.get('button[aria-label="Play"]');
    await play.trigger("click");
    await play.trigger("click");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(play.attributes("aria-busy")).toBe("true");
    expect(play.attributes()).toHaveProperty("disabled");
    expect(wrapper.get('[role="status"]').text()).toBe("Loading audio");
    const audio = wrapper.get("audio");
    __setPaused(audio.element, false);
    await audio.trigger("play");
    await audio.trigger("playing");
    pending.resolve();
    await flushPromises();
    expect(wrapper.emitted("play")).toHaveLength(1);
    await wrapper.get('button[aria-label="Pause"]').trigger("click");
    expect(audio.element.paused).toBe(true);
    expect(wrapper.emitted("pause")).toHaveLength(1);
    expect(
      wrapper.get('button[aria-label="Play"]').attributes(),
    ).not.toHaveProperty("disabled");
  });

  it("offers retry after rejected playback and clears the error when retry succeeds", async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(
      new Error("Cannot decode"),
    );
    const wrapper = await __mount();
    await wrapper.get('button[aria-label="Play"]').trigger("click");
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain("Could not play");
    expect(wrapper.get('[role="status"]').text()).toBe("");
    await wrapper
      .get('button[aria-label="Try playing again"]')
      .trigger("click");
    await flushPromises();
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledOnce();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.find('button[aria-label="Pause"]').exists()).toBe(true);
  });

  it("reflects native waiting, playing, pause, end and decode errors", async () => {
    const wrapper = await __mount();
    const audio = wrapper.get("audio");
    await audio.trigger("play");
    await audio.trigger("waiting");
    expect(wrapper.get('[role="status"]').text()).toBe("Loading audio");
    await audio.trigger("playing");
    expect(wrapper.get('[role="status"]').text()).toBe("");
    await audio.trigger("pause");
    expect(wrapper.find('button[aria-label="Play"]').exists()).toBe(true);
    expect(wrapper.emitted("pause")).toBeUndefined();
    await audio.trigger("play");
    await audio.trigger("ended");
    expect(wrapper.find('button[aria-label="Play"]').exists()).toBe(true);
    await audio.trigger("error");
    expect(wrapper.find('[role="alert"]').exists()).toBe(true);
    expect(wrapper.get('input[type="range"]').attributes()).toHaveProperty(
      "disabled",
    );
  });

  it.each([
    Number.NaN,
    Number.POSITIVE_INFINITY,
    0,
    -1,
  ])("keeps seeking disabled for unknown duration %s", async (duration) => {
    const wrapper = await __mount();
    Object.defineProperty(wrapper.get("audio").element, "duration", {
      value: duration,
    });
    await wrapper.get("audio").trigger("durationchange");
    expect(wrapper.text()).toContain("--:--");
    expect(wrapper.get('input[type="range"]').attributes()).toHaveProperty(
      "disabled",
    );
  });

  it("formats long recordings and synchronizes progress from native time updates", async () => {
    const wrapper = await __mount();
    const audio = wrapper.get("audio");
    Object.defineProperty(audio.element, "duration", {
      value: 3661.8,
    });
    await audio.trigger("loadedmetadata");
    audio.element.currentTime = 65.9;
    await audio.trigger("timeupdate");
    expect(wrapper.text()).toContain("1:05 / 1:01:01");
    const seek = wrapper.get<HTMLInputElement>('input[type="range"]');
    expect(seek.element.valueAsNumber).toBe(65.9);
    expect(seek.attributes("aria-valuetext")).toBe("1:05 of 1:01:01");
    expect(seek.attributes()).not.toHaveProperty("disabled");
  });

  it("seeks through the native range and emits one result per changed gesture", async () => {
    const wrapper = await __mount();
    const audio = wrapper.get("audio");
    Object.defineProperty(audio.element, "duration", {
      value: 20,
    });
    await audio.trigger("loadedmetadata");
    const seek = wrapper.get<HTMLInputElement>('input[type="range"]');
    seek.element.value = "8";
    await seek.trigger("input");
    expect(audio.element.currentTime).toBe(8);
    expect(wrapper.emitted("seek")).toBeUndefined();
    seek.element.value = "12";
    await seek.trigger("input");
    await seek.trigger("change");
    expect(audio.element.currentTime).toBe(12);
    expect(wrapper.emitted("seek")).toHaveLength(1);
    await seek.trigger("input");
    await seek.trigger("change");
    expect(wrapper.emitted("seek")).toHaveLength(1);
  });

  it("cycles speed and keeps keyboard focus without starting playback", async () => {
    const wrapper = await __mount();
    const audio = wrapper.get("audio");
    await [
      [
        1.25,
        "1.5",
      ],
      [
        1.5,
        "2",
      ],
      [
        2,
        "1",
      ],
      [
        1,
        "1.25",
      ],
    ].reduce(async (previous, [rate, next]) => {
      await previous;
      const speed = wrapper.get('button[aria-label^="Playback speed:"]');
      await speed.trigger("click", {
        detail: 0,
      });
      expect(audio.element.playbackRate).toBe(rate);
      expect(speed.text()).toBe(`${rate}×`);
      expect(speed.attributes("title")).toBe(`Switch to ${next}×`);
      expect(document.activeElement).toBe(speed.element);
    }, Promise.resolve());
    expect(wrapper.emitted("rateChange")).toHaveLength(4);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.load).not.toHaveBeenCalled();
    await wrapper.get('button[aria-label^="Playback speed:"]').trigger("click");
    audio.element.playbackRate = 1;
    await audio.trigger("loadedmetadata");
    expect(audio.element.playbackRate).toBe(1.25);
  });

  it("resets source state and ignores a rejected start from the previous source", async () => {
    const pending = Promise.withResolvers<void>();
    vi.mocked(HTMLMediaElement.prototype.play).mockReturnValueOnce(
      pending.promise,
    );
    const wrapper = await __mount();
    const oldAudio = wrapper.get("audio").element;
    await wrapper.get('button[aria-label^="Playback speed:"]').trigger("click");
    await wrapper.get('button[aria-label="Play"]').trigger("click");
    await wrapper.setProps({
      src: "/second.wav",
    });
    expect(oldAudio.hasAttribute("src")).toBe(false);
    expect(oldAudio.paused).toBe(true);
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledOnce();
    expect(wrapper.get("audio").element).not.toBe(oldAudio);
    expect(wrapper.get("audio").attributes("src")).toBe("/second.wav");
    expect(wrapper.get('button[aria-label^="Playback speed:"]').text()).toBe(
      "1×",
    );
    expect(wrapper.text()).toContain("0:00 / --:--");
    pending.reject(new Error("Old source aborted"));
    await flushPromises();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(
      wrapper.get('button[aria-label="Play"]').attributes(),
    ).not.toHaveProperty("disabled");
  });

  it("releases its media on unmount while another player retains its own rate", async () => {
    const first = await __mount();
    const second = await __mount("/other.wav");
    await first.get('button[aria-label^="Playback speed:"]').trigger("click");
    expect(second.get("audio").element.playbackRate).toBe(1);
    const oldAudio = first.get("audio").element;
    const pending = Promise.withResolvers<void>();
    vi.mocked(HTMLMediaElement.prototype.play).mockReturnValueOnce(
      pending.promise,
    );
    await first.get('button[aria-label="Play"]').trigger("click");
    wrappers.splice(wrappers.indexOf(first), 1);
    first.unmount();
    pending.reject(new Error("Removed"));
    await flushPromises();
    expect(oldAudio.hasAttribute("src")).toBe(false);
    expect(oldAudio.paused).toBe(true);
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledOnce();
    expect(second.find('[role="alert"]').exists()).toBe(false);
    expect(second.get("audio").attributes("src")).toBe("/other.wav");
  });
});
