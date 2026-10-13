import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { defineComponent, h, inject, nextTick } from "vue";

import type { UiContainerLoading } from "~/components/ui/Container/types.js";

import { UiContainerLoadingKey } from "~/components/ui/Container/provideInject.js";

import UiContainer from "~/components/ui/Container/UiContainer.vue";

let loadingApi: UiContainerLoading | undefined;

const LoadingConsumer = defineComponent(() => {
  loadingApi = inject(UiContainerLoadingKey);

  return () => h("button", "Action");
});

describe("UiContainer", () => {
  it("renders slot content and layout options", async () => {
    const wrapper = await mountSuspended(UiContainer, {
      props: {
        attachedTo: "left",
        fullHeight: true,
        padding: "12px",
      },
      slots: {
        default: "<p>Content</p>",
      },
    });
    const container = wrapper.get(".ui_container");

    expect(container.classes()).toContain("left");
    expect(container.attributes("style")).toContain("height: 100%");
    expect(container.attributes("style")).toContain("padding: 12px");
    expect(container.text()).toContain("Content");
  });

  it.each([
    "left",
    "top",
    "right",
    "bottom",
  ] as const)(
    "shows a border adjusted for its %s attachment",
    async (attachedTo) => {
      const wrapper = await mountSuspended(UiContainer, {
        props: {
          attachedTo,
          withBorder: true,
        },
      });
      const container = wrapper.get(".ui_container");

      expect(container.classes()).toEqual(
        expect.arrayContaining([
          attachedTo,
          "with_border",
        ]),
      );
    },
  );

  it("marks and blocks loading content by default", async () => {
    const wrapper = await mountSuspended(UiContainer, {
      props: {
        gradientType: 2,
        isLoading: true,
      },
      slots: {
        default: "<button>Action</button>",
      },
    });
    const container = wrapper.get(".ui_container");

    expect(container.attributes("aria-busy")).toBe("true");
    expect(container.classes()).toEqual(
      expect.arrayContaining([
        "loading",
        "loading_outline",
        "loading_gradient-2",
      ]),
    );
    expect(wrapper.get(".content").attributes()).toHaveProperty("inert");
    expect(wrapper.get('[role="status"]').text()).not.toBe("");
  });

  it("can show loading without blocking its content", async () => {
    const wrapper = await mountSuspended(UiContainer, {
      props: {
        blocking: false,
        isLoading: true,
      },
    });

    expect(wrapper.get(".ui_container").classes()).toContain("loading");
    expect(wrapper.get(".content").attributes()).not.toHaveProperty("inert");
  });

  it("counts independently registered loading operations", async () => {
    const wrapper = await mountSuspended(UiContainer, {
      slots: {
        default: () => h(LoadingConsumer),
      },
    });
    const releaseFirst = loadingApi?.start();
    const releaseSecond = loadingApi?.start({
      blocking: false,
    });
    await nextTick();

    expect(loadingApi?.isLoading.value).toBe(true);
    expect(wrapper.get(".content").attributes()).toHaveProperty("inert");

    releaseFirst?.();
    await nextTick();
    expect(loadingApi?.isLoading.value).toBe(true);
    expect(wrapper.get(".content").attributes()).not.toHaveProperty("inert");

    releaseSecond?.();
    await nextTick();
    expect(loadingApi?.isLoading.value).toBe(false);
  });

  it("releases a tracked operation after rejection", async () => {
    await mountSuspended(UiContainer, {
      slots: {
        default: () => h(LoadingConsumer),
      },
    });

    await expect(
      loadingApi?.track(() => Promise.reject(new Error("failed"))),
    ).rejects.toThrow("failed");
    expect(loadingApi?.isLoading.value).toBe(false);
  });
});
