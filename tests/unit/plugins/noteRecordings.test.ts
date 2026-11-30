/**
 * Account-ready draft restoration.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, shallowRef } from "vue";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  restore: vi.fn(),
  reset: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNuxtPlugin: (setup: unknown) => setup,
  useUserSession: mocks.session,
}));
vi.mock("~~/app/stores/spaces/values/notes/recordings/index.js", () => ({
  default: () => ({
    restore: mocks.restore,
    reset: mocks.reset,
    $dispose: mocks.dispose,
  }),
}));

import plugin from "~~/app/plugins/noteRecordings.client.js";

afterEach(() => vi.clearAllMocks());

describe("recording restoration plugin", () => {
  it("waits for authentication readiness, resets on logout and releases its watcher on app disposal", async () => {
    const loggedIn = shallowRef(false);
    const ready = shallowRef(false);
    const user = shallowRef<{
      id: string;
    } | null>(null);
    mocks.session.mockReturnValue({
      loggedIn,
      ready,
      user,
    });
    const unmount = vi.fn();
    const scope = effectScope();
    const setup = plugin as unknown as (app: {
      vueApp: {
        onUnmount: (callback: () => void) => void;
      };
    }) => void;
    scope.run(() =>
      setup({
        vueApp: {
          onUnmount: unmount,
        },
      }),
    );
    expect(mocks.restore).not.toHaveBeenCalled();
    expect(mocks.reset).toHaveBeenCalledOnce();
    loggedIn.value = true;
    user.value = {
      id: "first",
    };
    await nextTick();
    expect(mocks.restore).not.toHaveBeenCalled();
    ready.value = true;
    await nextTick();
    expect(mocks.restore).toHaveBeenCalledOnce();
    loggedIn.value = false;
    await nextTick();
    expect(mocks.reset).toHaveBeenCalledTimes(3);
    const dispose = unmount.mock.calls[0]?.[0] as () => void;
    dispose();
    expect(mocks.dispose).toHaveBeenCalledOnce();
    loggedIn.value = true;
    user.value = {
      id: "second",
    };
    await nextTick();
    expect(mocks.restore).toHaveBeenCalledOnce();
    scope.stop();
  });
});
