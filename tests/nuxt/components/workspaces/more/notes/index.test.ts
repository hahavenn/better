import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useNotesContentState from "~/components/workspaces/content/notes/state.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import NotesMore from "~/components/workspaces/more/notes/index.vue";

const mocks = vi.hoisted(() => ({
  activeWorkspace: {
    value: {
      id: "workspace-id",
    },
  },
  fetchFull: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteWithoutConfirm: false,
        progressBar: false,
      },
    },
  },
  isDesktop: {
    value: true,
  },
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/workspaces/index.ts", () => ({
  default: () => ({
    fetchFull: mocks.fetchFull,
    update: mocks.update,
  }),
}));
vi.mock("~/composables/useActiveWorkspace.js", () => ({
  default: () => mocks.activeWorkspace,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: mocks.isDesktop,
  }),
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: mocks.track,
  }),
}));
vi.mock("~/composables/useNotesFullWorkspace.js", () => ({
  default: () => mocks.fullWorkspace,
}));

describe("NotesMore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.fetchFull.mockResolvedValue({
      ok: true,
    });
    mocks.isDesktop.value = true;
    useNotesContentState().isNoteDragging.value = false;
  });

  it("persists only the toggled setting and refreshes the workspace", async () => {
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[0]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("workspace-id", {
      settings: {
        progressBar: true,
      },
    });
    expect(mocks.fetchFull).toHaveBeenCalledWith("workspace-id", {
      onError: "warning",
    });
  });

  it("does not refresh after a failed settings update", async () => {
    mocks.update.mockResolvedValue({
      ok: false,
    });
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[2]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.fetchFull).not.toHaveBeenCalled();
  });

  it("toggles drag mode locally without an API request", async () => {
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[3]
      ?.vm.$emit("update:modelValue", true);
    await wrapper.vm.$nextTick();

    expect(useNotesContentState().isNoteDragging.value).toBe(true);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
