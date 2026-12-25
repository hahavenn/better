/**
 * Tests for error-reports.
 *
 * @module-tag error-reports
 */

import { createPinia, defineStore, disposePinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, effectScope, onScopeDispose } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import useActionLoggerStore from "~~/app/stores/actionLogger/index.js";

import actionLoggerPlugin from "~~/app/plugins/actionLogger.client.js";

const mocks = vi.hoisted(() => ({
  hook: vi.fn(),
  listener: vi.fn(),
  unhook: vi.fn(),
  unlisten: vi.fn(),
  request: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNuxtPlugin: (setup: unknown) => setup,
  onScopeDispose,
  useEventListener: mocks.listener,
}));
vi.mock("~~/app/utils/fetch/safeFetch.js", () => ({
  default: mocks.request,
}));

const storage = new Map<string, string>();
const scopes: ReturnType<typeof effectScope>[] = [];
const piniaInstances: ReturnType<typeof createPinia>[] = [];
const documentMock = {
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

beforeEach(() => {
  storage.clear();
  vi.clearAllMocks();
  mocks.hook.mockReturnValue(mocks.unhook);
  mocks.listener.mockReturnValue(mocks.unlisten);
  mocks.request.mockResolvedValue({
    ok: true,
    data: {
      enabled: false,
    },
  });
  vi.stubGlobal("document", documentMock);
  vi.stubGlobal("betterActionLogger", undefined);
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});
afterEach(() => {
  for (const scope of scopes.splice(0)) {
    scope.stop();
  }
  for (const pinia of piniaInstances.splice(0)) {
    disposePinia(pinia);
  }
  vi.unstubAllGlobals();
});

async function start(path: string) {
  const pinia = createPinia();
  createApp(() => null).use(pinia);
  piniaInstances.push(pinia);
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/:pathMatch(.*)*",
        component: {
          render: () => null,
        },
      },
    ],
  });
  await router.push(path);
  const scope = effectScope();
  scopes.push(scope);
  // The mocked defineNuxtPlugin returns the setup callback itself.
  const app = {
    hook: mocks.hook,
    $pinia: pinia,
    $router: router,
  };
  const setup = actionLoggerPlugin as unknown as (context: typeof app) => void;
  scope.run(() => setup(app));
  return {
    router,
    scope,
    store: useActionLoggerStore(pinia),
  };
}

describe("action logger URL integration", () => {
  it("excludes vault values and names from password actions", {
    tags: [
      "space/passwords",
    ],
  }, async () => {
    const { store } = await start("/en?__errorReports=1");
    const privateValue = "Synthetic private field";
    defineStore("activeSpace", {
      state: () => ({
        activeId: "vault",
      }),
    })();
    defineStore("spaces", {
      state: () => ({
        spaces: [],
        fullSpace: {
          id: "vault",
          type: "passwords",
          name: privateValue,
          baseSettings: {
            pinned: false,
            deleteRequiresPassword: true,
          },
          settings: null,
          values: {
            password: privateValue,
          },
        },
      }),
    })();
    globalThis.betterActionLogger.add("passwords.reveal");
    expect(store.actions[0]).toMatchObject({
      target: "passwords.reveal",
      spaceType: "passwords",
      settings: "",
    });
    expect(JSON.stringify(store.actions)).not.toContain(privateValue);
  });

  it("applies the initial switch and subsequent links while retaining sanitized diagnostics", async () => {
    const { router, store } = await start("/en?__errorReports=1");
    expect(globalThis.betterActionLogger.isEnabled()).toBe(true);
    globalThis.betterActionLogger.add("space.open");
    expect(store.actions).toHaveLength(1);
    expect(store.actions[0]?.route).toBe("/en");
    await router.push("/ru/settings?__errorReports=0");
    expect(globalThis.betterActionLogger.isEnabled()).toBe(false);
    globalThis.betterActionLogger.add("settings.open");
    expect(store.actions).toHaveLength(1);
    await router.push("/en?__errorReports=1&__errorReports=1");
    expect(store.enabled).toBe(false);
    await router.push("/en/profile");
    expect(store.enabled).toBe(false);
    await router.push("/en?__errorReports=1");
    globalThis.betterActionLogger.add("profile.open");
    expect(store.actions).toHaveLength(2);
  });

  it("ignores an aborted navigation and disables a deployment-enabled logger", async () => {
    mocks.request.mockResolvedValue({
      ok: true,
      data: {
        enabled: true,
      },
    });
    const { router, store } = await start("/en?__errorReports=0");
    mocks.hook.mock.calls[0]?.[1]();
    await vi.waitFor(() => expect(store.siteEnabled).toBe(true));
    expect(store.enabled).toBe(false);
    const removeGuard = router.beforeEach(() => false);
    try {
      await router.push("/en?__errorReports=1");
      expect(store.enabled).toBe(false);
    } finally {
      removeGuard();
    }
  });

  it("replaces the mounted read on focus and aborts the final read on disposal", async () => {
    const { scope } = await start("/en");
    expect(mocks.hook).toHaveBeenCalledWith(
      "app:mounted",
      expect.any(Function),
    );
    expect(mocks.listener).toHaveBeenCalledWith("focus", expect.any(Function));
    mocks.hook.mock.calls[0]?.[1]();
    const first = mocks.request.mock.calls[0]?.[1].signal;
    expect(first.aborted).toBe(false);
    await mocks.listener.mock.calls[0]?.[1]();
    expect(first.aborted).toBe(true);
    const last = mocks.request.mock.calls[1]?.[1].signal;
    scope.stop();
    expect(last.aborted).toBe(true);
    expect(mocks.unlisten).toHaveBeenCalledOnce();
    expect(mocks.unhook).toHaveBeenCalledOnce();
  });

  it("removes the route hook, click listener and owned console API on scope disposal", async () => {
    const { router, scope, store } = await start("/en?__errorReports=1");
    const clickHandler = documentMock.addEventListener.mock.calls[0]?.[1];
    expect(clickHandler).toBeTypeOf("function");
    scope.stop();
    scope.stop();
    expect(documentMock.removeEventListener).toHaveBeenCalledExactlyOnceWith(
      "click",
      clickHandler,
      {
        capture: true,
      },
    );
    expect(globalThis.betterActionLogger).toBeUndefined();
    await router.push("/en?__errorReports=0");
    expect(store.enabled).toBe(true);
  });

  it("does not remove a replacement console API when the old scope stops", async () => {
    const { scope } = await start("/en?__errorReports=1");
    const replacement = {
      ...globalThis.betterActionLogger,
    };
    globalThis.betterActionLogger = replacement;
    scope.stop();
    expect(globalThis.betterActionLogger).toBe(replacement);
  });
});
