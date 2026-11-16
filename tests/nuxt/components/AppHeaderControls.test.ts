/**
 * Tests for error-reports and files.
 *
 * @module-tag error-reports
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import type { VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

const desktop = shallowRef(true);
const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  toast: vi.fn(),
}));
vi.mock("~/stores/actionLogger/index.ts", () => ({
  default: () => ({
    enabled: true,
    actions: [],
  }),
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: desktop,
  }),
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => mocks.request,
}));
vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: mocks.toast,
  }),
}));

import AppHeaderControls from "~/components/AppHeaderControls.vue";

let wrapper: VueWrapper;
beforeEach(() => {
  vi.resetAllMocks();
  desktop.value = true;
});
afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = "";
});

async function mount() {
  wrapper = await mountSuspended(AppHeaderControls, {
    attachTo: document.body,
    global: {
      stubs: {
        UiSelect: true,
        UiLinkButton: true,
      },
    },
  });
}
async function chooseFile() {
  const input = wrapper.get('input[type="file"]');
  Object.defineProperty(input.element, "files", {
    configurable: true,
    value: [
      new File(
        [
          "diagnostic",
        ],
        "evidence.log",
      ),
    ],
  });
  await input.trigger("change");
}

describe("header report draft ownership", () => {
  it("keeps attachments and description after close, reopen and a switch to mobile controls", async () => {
    await mount();
    await wrapper.get('[data-action-log="errorReport.open"]').trigger("click");
    await wrapper.get("textarea").setValue("Keep draft");
    await chooseFile();
    await wrapper.get('[aria-expanded="true"]').trigger("click");
    expect(wrapper.find("textarea").exists()).toBe(false);
    await wrapper.get('[data-action-log="errorReport.open"]').trigger("click");
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "Keep draft",
    );
    expect(wrapper.text()).toContain("evidence.log");
    await wrapper.get('[aria-expanded="true"]').trigger("click");
    desktop.value = false;
    await wrapper.vm.$nextTick();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const triggers = wrapper.findAll('[data-action-log="errorReport.open"]');
    await triggers.at(-1)?.trigger("click");
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "Keep draft",
    );
    expect(wrapper.text()).toContain("evidence.log");
  });
  it("finishes a pending request even after its form unmounts and never reopens a closed menu", async () => {
    const deferred = Promise.withResolvers<{
      ok: true;
      data: {
        id: string;
      };
    }>();
    mocks.request.mockReturnValue(deferred.promise);
    await mount();
    await wrapper.get('[data-action-log="errorReport.open"]').trigger("click");
    await wrapper.get("textarea").setValue("Problem");
    await chooseFile();
    await wrapper.get("form").trigger("submit");
    await wrapper.get('[aria-expanded="true"]').trigger("click");
    expect(wrapper.find("form").exists()).toBe(false);
    await wrapper.get('[data-action-log="errorReport.open"]').trigger("click");
    expect(
      wrapper.get('button[type="submit"]').attributes("disabled"),
    ).toBeDefined();
    await wrapper.get("form").trigger("submit");
    expect(mocks.request).toHaveBeenCalledTimes(1);
    await wrapper.get('[aria-expanded="true"]').trigger("click");
    deferred.resolve({
      ok: true,
      data: {
        id: "report",
      },
    });
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledTimes(1));
    expect(wrapper.find("form").exists()).toBe(false);
    await wrapper.get('[data-action-log="errorReport.open"]').trigger("click");
    expect((wrapper.get("textarea").element as HTMLTextAreaElement).value).toBe(
      "",
    );
    expect(wrapper.text()).not.toContain("evidence.log");
    expect(
      wrapper.get('input[type="file"]').attributes("disabled"),
    ).toBeUndefined();
  });
});
