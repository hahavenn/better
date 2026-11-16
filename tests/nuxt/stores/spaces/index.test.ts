/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import useSpacesStore from "~/stores/spaces/index.js";

const StoreConsumer = defineComponent(() => {
  useSpacesStore();

  return () => h("div");
});

describe("spaces store", () => {
  it("can be created from component setup without a local i18n scope", async () => {
    await expect(mountSuspended(StoreConsumer)).resolves.toBeDefined();
  });
});
