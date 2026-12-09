import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import type { NuxtError } from "nuxt/app";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, onErrorCaptured, shallowRef } from "vue";

import ErrorScreen from "~/error.vue";
import ServerErrorPreview from "~/pages/__test/error_page.vue";
import NotFoundPreview from "~/pages/__test/not_found_page.vue";

mockNuxtImport("useUserSession", () => () => ({
  loggedIn: shallowRef(false),
}));

enableAutoUnmount(afterEach);

describe("localized error previews", () => {
  it.each([
    {
      component: ServerErrorPreview,
      status: 500,
      heading: "Something went wrong :(",
    },
    {
      component: NotFoundPreview,
      status: 404,
      heading: "Page not found :(",
    },
  ])(
    "opens the real $status screen through the error boundary",
    async ({ component, status, heading }) => {
      const error = shallowRef<NuxtError>();
      const boundary = defineComponent(() => {
        onErrorCaptured((caught) => {
          error.value = caught as NuxtError;
          return false;
        });
        return () =>
          error.value
            ? h(ErrorScreen, {
                error: error.value,
              })
            : h(component);
      });
      const wrapper = await mountSuspended(boundary, {
        global: {
          stubs: {
            AppHeader: true,
            UiToastHost: true,
            UploadsPanel: true,
          },
        },
      });
      expect(error.value).toMatchObject({
        statusCode: status,
        fatal: true,
      });
      expect(wrapper.get("h1").text()).toBe(heading);
      expect(wrapper.get('[data-action-log="error.home"]').text()).toBe(
        "Go to the home page",
      );
    },
  );
});
