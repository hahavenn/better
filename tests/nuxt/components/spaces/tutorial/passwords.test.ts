/**
 * Device-specific password tutorial steps.
 *
 * @module-tag space/passwords
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import { SpaceTutorialEventChannelKey } from "~/components/spaces/tutorial/provideInject.js";

import Tutorial from "~/components/spaces/tutorial/passwords/index.vue";

const mobile = ref(false);
vi.mock("~/composables/useBreakpoints.js", () => ({
  default: () => ({
    isMobile: mobile,
  }),
}));

describe("Passwords tutorial", () => {
  it.each([
    true,
    false,
  ])(
    "explains the active editor and only offers a lock for master mode, mobile %s",
    async (isMobile) => {
      mobile.value = isMobile;
      const store = usePasswordsUiStore();
      store.summary = {
        count: 0,
        contentRevision: 1,
        mode: "server",
        generation: 1,
        wrappingRevision: 1,
      };
      let listener: ((event: string) => void) | undefined;
      const release = vi.fn();
      const update = vi.fn<(steps: UiTutorialStep[]) => void>();
      const wrapper = await mountSuspended(Tutorial, {
        props: {
          steps: [],
          "onUpdate:steps": update,
        },
        global: {
          provide: {
            [SpaceTutorialEventChannelKey as symbol]: {
              emit: vi.fn(),
              subscribe(handler: (event: string) => void) {
                listener = handler;

                return release;
              },
            },
          },
        },
      });
      const steps = () => update.mock.calls.at(-1)?.[0] ?? [];
      expect(steps().map((step) => step.id)).toEqual([
        "passwords-add",
        "passwords-editor",
        "passwords-save",
        "passwords-row",
      ]);
      expect(steps()[1]?.title).toBe(
        isMobile ? "Fill in the form" : "Fill in the row",
      );
      expect(steps()[2]?.description).toContain(
        isMobile ? "bottom" : "check mark",
      );
      listener?.("passwords.created");
      expect(wrapper.emitted("advance")).toEqual([
        [
          "passwords-save",
        ],
      ]);
      store.summary = {
        ...store.summary,
        mode: "master",
      };
      await wrapper.vm.$nextTick();
      expect(steps().at(-1)?.id).toBe("passwords-lock");
      wrapper.unmount();
      expect(release).toHaveBeenCalledOnce();
      store.reset();
    },
  );
});
