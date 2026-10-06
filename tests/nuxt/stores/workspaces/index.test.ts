import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import useWorkspacesStore from "~/stores/workspaces/index.js";

const StoreConsumer = defineComponent(() => {
  useWorkspacesStore();

  return () => h("div");
});

describe("workspaces store", () => {
  it("can be created from component setup without a local i18n scope", async () => {
    await expect(mountSuspended(StoreConsumer)).resolves.toBeDefined();
  });
});
