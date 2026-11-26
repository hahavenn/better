/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { createPinia, disposePinia, setActivePinia } from "pinia";
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, onScopeDispose } from "vue";

import useRequestsStore from "~~/app/stores/requests.js";

vi.mock("#imports", () => ({
  defineNuxtPlugin: (definition: { setup: () => void }) => definition,
  onScopeDispose,
}));

import requestsPlugin from "~~/app/plugins/requests.client.js";

afterEach(() => vi.unstubAllGlobals());

describe("client request plugin", () => {
  it("owns the native transport until scope disposal and restores the original", async () => {
    const original = vi
      .fn<typeof fetch>()
      .mockImplementation(() => new Promise(() => undefined));
    vi.stubGlobal("fetch", original);
    vi.stubGlobal("location", {
      origin: "https://better.test",
    });
    const pinia = createPinia();
    setActivePinia(pinia);
    const scope = effectScope();
    const setup = (
      requestsPlugin as unknown as {
        setup: () => void;
      }
    ).setup;
    scope.run(setup);
    expect(globalThis.fetch).not.toBe(original);
    const pending = fetch("/api/spaces");
    const assertion = expect(pending).rejects.toMatchObject({
      name: "AbortError",
    });
    scope.stop();
    await assertion;
    expect(globalThis.fetch).toBe(original);
    expect(useRequestsStore().isBlocked).toBe(true);
    const replacement = effectScope();
    replacement.run(setup);
    expect(useRequestsStore().isBlocked).toBe(false);
    expect(useRequestsStore().getSignal().aborted).toBe(false);
    replacement.stop();
    expect(globalThis.fetch).toBe(original);
    disposePinia(pinia);
  });
});
