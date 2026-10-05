import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, nextTick, shallowRef } from "vue";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";

const activeWorkspace = shallowRef<Workspace | null>(null);
const isDesktop = shallowRef(true);

const duplicateMock = vi.fn();
const fetchMock = vi.fn();
const fetchFullMock = vi.fn();
const removeMock = vi.fn();
const showToastMock = vi.fn();
const trackMock = vi.fn(async (operation: () => Promise<unknown>) =>
  operation(),
);
const updateMock = vi.fn();

vi.mock("~/stores/workspaces/index.ts", () => ({
  default: () => ({
    duplicate: duplicateMock,
    fetch: fetchMock,
    fetchFull: fetchFullMock,
    remove: removeMock,
    update: updateMock,
  }),
}));

vi.mock("~/composables/useActiveWorkspace.ts", () => ({
  default: () => computed(() => activeWorkspace.value),
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop,
  }),
}));

vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: trackMock,
  }),
}));

vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));

vi.mock("~/components/workspaces/content/_.ts", () => ({
  default: {
    notes: {
      template: '<div data-testid="workspace-content">Content</div>',
    },
  },
}));

vi.mock("~/components/workspaces/controls/_.ts", () => ({
  default: {
    notes: {
      template: '<div data-testid="workspace-controls">Controls</div>',
    },
  },
}));

vi.mock("~/components/workspaces/more/_.ts", () => ({
  default: {
    notes: {
      template: '<div data-testid="workspace-more">More</div>',
    },
  },
}));

import ActiveWorkspace from "~/components/workspaces/ActiveWorkspace.vue";

type Workspace = {
  id: string;
  name: string | null;
  description: string | null;
  type: "notes";
  baseSettings: {
    pinned: boolean;
  };
};

function createWorkspace(): Workspace {
  return {
    id: "workspace-id",
    name: "Workspace",
    description: "Description",
    type: "notes",
    baseSettings: {
      pinned: false,
    },
  };
}

describe("ActiveWorkspace", () => {
  beforeEach(() => {
    activeWorkspace.value = createWorkspace();
    isDesktop.value = true;
    duplicateMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    fetchMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    fetchFullMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    removeMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
    showToastMock.mockReset();
    trackMock.mockClear();
    updateMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
  });

  afterEach(() => {
    document.body.classList.remove("fullscreen-mode");
    document.body.innerHTML = "";
  });

  it("renders the active workspace contract and registered components", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    const panel = wrapper.get('[role="tabpanel"]');

    expect(panel.attributes("aria-labelledby")).toContain("workspace-id");
    expect(wrapper.get("h1.name").text()).toBe("Workspace");
    expect(wrapper.get("p.description").text()).toBe("Description");
    expect(wrapper.find('[data-testid="workspace-content"]').exists()).toBe(
      true,
    );
    expect(wrapper.find('[data-testid="workspace-controls"]').exists()).toBe(
      true,
    );
  });

  it("toggles fullscreen from the keyboard and cleans it on unmount", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace, {
      attachTo: document.body,
    });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        code: "KeyF",
        key: "f",
      }),
    );
    await nextTick();
    expect(document.body.classList).toContain("fullscreen-mode");

    wrapper.unmount();
    expect(document.body.classList).not.toContain("fullscreen-mode");
  });

  it("duplicates the workspace and reports success", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");
    const buttons = wrapper.findAllComponents(UiButton);

    await buttons[3]?.trigger("click");

    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(duplicateMock).toHaveBeenCalledWith("workspace-id");
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
  });

  it("persists pinning and refreshes list and full data", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper.getComponent(UiCheckbox).get("button").trigger("click");

    expect(updateMock).toHaveBeenCalledWith("workspace-id", {
      baseSettings: {
        pinned: true,
      },
    });
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(undefined, {
        onError: "warning",
      });
      expect(fetchFullMock).toHaveBeenCalledWith("workspace-id", {
        onError: "warning",
      });
    });
  });

  it("saves a changed field and refreshes workspace data", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);

    wrapper.getComponent(UiEditableField).vm.$emit("save", "Renamed");
    await nextTick();
    await nextTick();

    expect(updateMock).toHaveBeenCalledWith("workspace-id", {
      name: "Renamed",
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(fetchFullMock).toHaveBeenCalledWith("workspace-id", {
      onError: "warning",
    });
  });

  it("deletes the workspace after confirmation", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    const buttons = wrapper.findAllComponents(UiButton);
    await buttons.at(-1)?.trigger("click");
    await nextTick();

    document.body.querySelectorAll("button")[1]?.click();
    await nextTick();
    await nextTick();

    expect(removeMock).toHaveBeenCalledWith("workspace-id");
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    wrapper.unmount();
  });
});
