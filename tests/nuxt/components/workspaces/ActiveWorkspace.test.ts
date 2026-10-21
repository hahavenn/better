import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, nextTick, shallowRef } from "vue";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const activeWorkspace = shallowRef<Workspace | null>(null);
const isDesktop = shallowRef(true);

const duplicateMock = vi.fn();
const fetchMock = vi.fn();
const fetchFullMock = vi.fn();
const removeMock = vi.fn();
const setActiveMock = vi.fn();
const showToastMock = vi.fn();
const trackMock = vi.fn(async (operation: () => Promise<unknown>) =>
  operation(),
);
const updateMock = vi.fn();
const { formatTimestampMock } = vi.hoisted(() => ({
  formatTimestampMock: vi.fn(
    (
      timestamp: string,
    ): {
      date: string;
      relative: string;
      time: string;
    } =>
      timestamp === "2026-10-15T13:34:00.000Z"
        ? {
            date: "10/15/2026",
            relative: "yesterday",
            time: "04:34 PM",
          }
        : {
            date: "09/15/2026",
            relative: "a month ago",
            time: "12:20 PM",
          },
  ),
}));

vi.mock("~/stores/workspaces/index.ts", () => ({
  default: () => ({
    duplicate: duplicateMock,
    fetch: fetchMock,
    fetchFull: fetchFullMock,
    remove: removeMock,
    update: updateMock,
  }),
}));

vi.mock("~/stores/workspaces/active.ts", () => ({
  default: () => ({
    setActive: setActiveMock,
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

vi.mock("~/utils/date/formatTimestamp.ts", () => ({
  default: formatTimestampMock,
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
  createdAt: string;
  updatedAt: string;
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
    createdAt: "2026-09-15T09:20:00.000Z",
    updatedAt: "2026-10-15T13:34:00.000Z",
  };
}

describe("ActiveWorkspace", () => {
  beforeEach(() => {
    activeWorkspace.value = createWorkspace();
    isDesktop.value = true;
    duplicateMock.mockReset().mockResolvedValue({
      data: {
        id: "duplicate-id",
      },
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
    setActiveMock.mockReset();
    showToastMock.mockReset();
    formatTimestampMock.mockClear();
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

  it("labels the generic action and settings sections in the dropdown", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);

    await wrapper.getComponent(UiButton).trigger("click");

    const panelText = wrapper.get(".dropdown_panel").text();
    const actionsHeadingIndex = panelText.indexOf("Actions");
    const editNameIndex = panelText.indexOf("Edit name");
    const settingsHeadingIndex = panelText.indexOf("Settings");
    const pinSettingIndex = panelText.indexOf("Pin to list");

    expect(actionsHeadingIndex).toBeGreaterThanOrEqual(0);
    expect(actionsHeadingIndex).toBeLessThan(editNameIndex);
    expect(settingsHeadingIndex).toBeGreaterThan(editNameIndex);
    expect(settingsHeadingIndex).toBeLessThan(pinSettingIndex);
  });

  it("renders creation and modification metadata at the end of the dropdown", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");

    const typeSpecificOptions = wrapper.get('[data-testid="workspace-more"]');
    const timestamps = wrapper.get(".workspace_timestamps");
    const timestampRows = timestamps.findAll("p");
    const dividers = wrapper.findAllComponents(UiDivider);

    expect(timestampRows.map((row) => row.get("strong").text())).toEqual([
      "Last modified:",
      "Created:",
    ]);
    expect(timestampRows.map((row) => row.get("span").text())).toEqual([
      "10/15/2026 at 04:34 PM (yesterday)",
      "09/15/2026 at 12:20 PM (a month ago)",
    ]);
    expect(timestampRows.every((row) => row.find("br").exists())).toBe(true);
    expect(dividers).toHaveLength(3);
    expect(typeSpecificOptions.element.nextElementSibling).toBe(
      dividers.at(-1)?.element,
    );
    expect(timestamps.element.previousElementSibling).toBe(
      dividers.at(-1)?.element,
    );
    expect(timestamps.find("button, input").exists()).toBe(false);
    expect(formatTimestampMock).toHaveBeenCalledWith(
      activeWorkspace.value?.updatedAt,
      expect.objectContaining({
        locale: "en",
        relativeLabels: {
          monthAgo: "a month ago",
          today: "today",
          yearAgo: "a year ago",
          yesterday: "yesterday",
        },
      }),
    );
  });

  it("links to the active workspace type documentation in a new tab", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");

    const documentationLink = wrapper.get(
      '[data-action-log="workspace.documentation.open"]',
    );

    expect(documentationLink.attributes("href")).toBe(
      "http://localhost:3000/docs/entities/workspaces/notes/forUsers.html",
    );
    expect(documentationLink.attributes("rel")).toBe("noopener noreferrer");
    expect(documentationLink.attributes("target")).toBe("_blank");
    expect(documentationLink.attributes("aria-label")).toBe(
      "Open documentation for this workspace type",
    );
    expect(documentationLink.text()).toContain("Documentation");
    expect(documentationLink.findComponent(UiIcon).props("icon")).toBe(
      "open_in_tab",
    );

    await documentationLink.trigger("click");

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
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

  it("activates a duplicate after refreshing the workspace list", async () => {
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");
    const buttons = wrapper.findAllComponents(UiButton);

    await buttons[3]?.trigger("click");

    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(duplicateMock).toHaveBeenCalledWith("workspace-id");
    expect(setActiveMock).toHaveBeenCalledWith("duplicate-id");
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(fetchMock.mock.invocationCallOrder[0]).toBeLessThan(
      setActiveMock.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("keeps the current workspace when duplication fails", async () => {
    duplicateMock.mockResolvedValue({
      error: {
        message: "Duplicate failed",
      },
      ok: false,
    });
    const wrapper = await mountSuspended(ActiveWorkspace);
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper.findAllComponents(UiButton)[3]?.trigger("click");

    expect(setActiveMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(fetchFullMock).not.toHaveBeenCalled();
    expect(showToastMock).not.toHaveBeenCalled();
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
