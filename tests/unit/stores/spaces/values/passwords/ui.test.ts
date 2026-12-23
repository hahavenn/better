/**
 * One-time key handoff and cleanup.
 *
 * @module-tag space/passwords
 */
import { createPinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import usePasswordsUiStore from "~~/app/stores/spaces/values/passwords/ui.js";

const browser = new EventTarget();

describe("Password space lifetime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", browser);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("only releases a key once for a matching space and context", () => {
    const life = usePasswordsUiStore(createPinia()).lifetime();
    const key = new Uint8Array([
      1,
    ]);
    const cancel = life.prepare("a", "one", key);
    const next = new Uint8Array([
      2,
    ]);
    life.prepare("b", "two", next);
    cancel();
    expect(key[0]).toBe(0);
    expect(life.take("b", "two")).toBe(next);
    expect(life.take("b", "two")).toBeNull();
    expect(next[0]).toBe(2);
    expect(vi.getTimerCount()).toBe(0);
  });
  it.each([
    "timeout",
    "pagehide",
    "reset",
    "mismatch",
  ])("clears unused bytes on %s", (reason) => {
    const store = usePasswordsUiStore(createPinia());
    const life = store.lifetime();
    const key = new Uint8Array([
      1,
    ]);
    life.prepare("a", "one", key);
    if (reason === "timeout") {
      vi.advanceTimersByTime(30_000);
    }
    if (reason === "pagehide") {
      browser.dispatchEvent(new Event("pagehide"));
    }
    if (reason === "reset") {
      store.reset();
    }
    if (reason === "mismatch") {
      expect(life.take("a", "two")).toBeNull();
    }
    expect(key[0]).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(life.take("a", "one")).toBeNull();
  });
});
