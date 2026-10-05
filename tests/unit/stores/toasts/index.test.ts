import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useToastsStore from "~~/app/stores/toasts/index.js";

describe("toasts store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("creates a toast with generated defaults", () => {
    const store = useToastsStore();

    expect(
      store.show({
        description: "Saved",
        type: "success",
      }),
    ).toEqual({
      id: "1",
      description: "Saved",
      duration: 8000,
      title: null,
      type: "success",
    });
    expect(store.toasts).toHaveLength(1);
  });

  it("preserves an explicit title and duration", () => {
    const store = useToastsStore();

    expect(
      store.show({
        description: "Try again",
        duration: 1500,
        title: "Request failed",
        type: "error",
      }),
    ).toMatchObject({
      duration: 1500,
      title: "Request failed",
    });
  });

  it("deduplicates identical toast content", () => {
    const store = useToastsStore();
    const data = {
      description: "Saved",
      type: "success" as const,
    };

    const first = store.show(data);
    const repeated = store.show({
      ...data,
      duration: 100,
    });

    expect(repeated).toBe(first);
    expect(store.toasts).toEqual([
      first,
    ]);
  });

  it("does not deduplicate different types, titles or descriptions", () => {
    const store = useToastsStore();

    store.show({
      description: "Message",
      type: "info",
    });
    store.show({
      description: "Message",
      type: "warning",
    });
    store.show({
      description: "Other",
      type: "info",
    });
    store.show({
      description: "Message",
      title: "Title",
      type: "info",
    });

    expect(store.toasts).toHaveLength(4);
    expect(store.toasts.map(({ id }) => id)).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
  });

  it("dismisses by id and ignores an unknown id", () => {
    const store = useToastsStore();
    const first = store.show({
      description: "First",
      type: "info",
    });
    const second = store.show({
      description: "Second",
      type: "info",
    });

    store.dismiss(first.id);
    store.dismiss("unknown");

    expect(store.toasts).toEqual([
      second,
    ]);
  });

  it("resets the queue", () => {
    const store = useToastsStore();
    store.show({
      description: "Message",
      type: "info",
    });

    store.reset();

    expect(store.toasts).toEqual([]);
  });
});
