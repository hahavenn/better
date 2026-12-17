/**
 * Saved avatar state and stale session response suppression.
 *
 * @module-tag profile
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useAvatar from "~/stores/profile/avatar.js";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
}));
vi.mock("#imports", () => ({
  useRequestHeaders: () => ({
    cookie: "session",
  }),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
const photo = {
  id: "version",
  width: 8,
  height: 8,
  size: 100,
};
beforeEach(() => {
  setActivePinia(createPinia());
  mocks.request.mockReset();
});
describe("avatar store", () => {
  it("deduplicates a pending read and loads only once after success", async () => {
    const pending = Promise.withResolvers<{
      ok: true;
      data: {
        avatar: typeof photo;
      };
    }>();
    mocks.request.mockReturnValue(pending.promise);
    const store = useAvatar();
    const first = store.load();
    const second = store.load();
    expect(mocks.request).toHaveBeenCalledOnce();
    pending.resolve({
      ok: true,
      data: {
        avatar: photo,
      },
    });
    await Promise.all([
      first,
      second,
    ]);
    await store.load();
    expect(mocks.request).toHaveBeenCalledOnce();
    expect(store.avatar).toEqual(photo);
  });
  it.each([
    "save",
    "reset",
  ])(
    "aborts an old read and rejects its late result after %s",
    async (action) => {
      const pending = Promise.withResolvers<{
        ok: true;
        data: {
          avatar: typeof photo;
        };
      }>();
      mocks.request.mockReturnValue(pending.promise);
      const store = useAvatar();
      const load = store.load();
      const signal = mocks.request.mock.calls[0]?.[1].signal as AbortSignal;
      if (action === "save") {
        store.accept(null);
      } else {
        store.reset();
      }
      expect(signal.aborted).toBe(true);
      pending.resolve({
        ok: true,
        data: {
          avatar: photo,
        },
      });
      await load;
      expect(store.avatar).toBeNull();
      expect(store.isLoaded).toBe(action === "save");
    },
  );
  it("retries failed reads and clears saved metadata at session reset", async () => {
    mocks.request.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 503,
      },
    });
    const store = useAvatar();
    await store.load();
    expect(store.isLoaded).toBe(false);
    mocks.request.mockResolvedValueOnce({
      ok: true,
      data: {
        avatar: photo,
      },
    });
    await store.load();
    expect(store.avatar).toEqual(photo);
    store.reset();
    expect(store.avatar).toBeNull();
    expect(store.isLoaded).toBe(false);
  });
  it("does not let an old completion clear a newer session request", async () => {
    const old = Promise.withResolvers<{
      ok: true;
      data: {
        avatar: typeof photo;
      };
    }>();
    const current = Promise.withResolvers<{
      ok: true;
      data: {
        avatar: typeof photo;
      };
    }>();
    mocks.request
      .mockReturnValueOnce(old.promise)
      .mockReturnValueOnce(current.promise);
    const store = useAvatar();
    const abandoned = store.load();
    store.reset();
    const fresh = store.load();
    old.resolve({
      ok: true,
      data: {
        avatar: photo,
      },
    });
    await abandoned;
    const joined = store.load();
    expect(mocks.request).toHaveBeenCalledTimes(2);
    current.resolve({
      ok: true,
      data: {
        avatar: photo,
      },
    });
    await Promise.all([
      fresh,
      joined,
    ]);
    expect(store.avatar).toEqual(photo);
  });
});
