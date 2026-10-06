import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_ACTION_LOG_ENTRIES } from "~~/shared/constants/errorReports.js";

import useActionLoggerStore from "~~/app/stores/actionLogger/index.js";

const storage = new Map<string, string>();

vi.stubGlobal("sessionStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  removeItem: (key: string) => storage.delete(key),
  setItem: (key: string, value: string) => storage.set(key, value),
});

const createAction = (target: string) => ({
  target,

  baseSettings: "",
  route: "/en",
  settings: "",
  workspaceType: null,

  createdAt: "2026-10-06T12:34:56.789Z",
});

describe("action logger store", () => {
  beforeEach(() => {
    storage.clear();
    setActivePinia(createPinia());
  });

  it("combines environment and session enablement", () => {
    const store = useActionLoggerStore();

    store.hydrate(false);
    expect(store.enabled).toBe(false);

    store.enable();
    expect(store.enabled).toBe(true);

    store.disable();
    expect(store.enabled).toBe(false);

    store.hydrate(true);
    store.disable();
    expect(store.enabled).toBe(true);
  });

  it("hydrates valid actions and discards malformed storage", () => {
    storage.set(
      "better.actionLogger.actions",
      JSON.stringify([
        createAction("workspace.open"),
      ]),
    );

    const store = useActionLoggerStore();
    store.hydrate(false);
    expect(store.actions).toEqual([
      createAction("workspace.open"),
    ]);

    storage.set("better.actionLogger.actions", "not-json");
    setActivePinia(createPinia());
    const malformedStore = useActionLoggerStore();
    malformedStore.hydrate(false);
    expect(malformedStore.actions).toEqual([]);
  });

  it("keeps the latest actions in oldest-to-newest order", () => {
    const store = useActionLoggerStore();
    store.hydrate(false);

    for (let index = 0; index <= MAX_ACTION_LOG_ENTRIES; index += 1) {
      store.add(createAction(`action.item${index}`));
    }

    expect(store.actions).toHaveLength(MAX_ACTION_LOG_ENTRIES);
    expect(store.actions[0]?.target).toBe("action.item1");
    expect(store.actions.at(-1)?.target).toBe(
      `action.item${MAX_ACTION_LOG_ENTRIES}`,
    );
    expect(
      JSON.parse(storage.get("better.actionLogger.actions") ?? "[]"),
    ).toEqual(store.actions);
  });

  it("ignores an invalid action", () => {
    const store = useActionLoggerStore();
    store.hydrate(false);

    store.add({
      ...createAction(""),
      target: "",
    });

    expect(store.actions).toEqual([]);
  });
});
