import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths";
import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import SettingsPage from "~/pages/settings.vue";

const { navigateToMock, route } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
  route: {
    hash: "",
    path: "/en/settings/account",
  },
}));

const loggerAddMock = vi.fn();
const previousActionLogger = globalThis.betterActionLogger;

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);

describe("settings page", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    loggerAddMock.mockReset();
    globalThis.betterActionLogger = {
      add: loggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
    route.path = "/en/settings/account";
  });

  afterEach(() => {
    vi.restoreAllMocks();

    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }

    route.hash = "";
  });

  it("renders all sections and marks the current section and subsection", async () => {
    route.hash = `#${SETTINGS_SECTIONS.account.subsections.password.id}`;
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const links = wrapper.findAllComponents(UiLinkButton);
    const subsectionLinks = wrapper.findAll(
      '[data-action-log="settings.subsection.open"]',
    );
    const select = wrapper.getComponent(UiSelect);

    expect(links).toHaveLength(Object.values(SETTINGS_SECTIONS).length);
    expect(links.map((link) => link.text())).toEqual([
      "Account",
      "Application",
      "Notifications",
    ]);
    expect(links[0]?.attributes("aria-current")).toBe("page");
    expect(links[1]?.attributes("aria-current")).toBeUndefined();
    expect(subsectionLinks.map((link) => link.text())).toEqual([
      "Change username",
      "Change password",
      "Delete account",
    ]);
    expect(subsectionLinks.map((link) => link.attributes("href"))).toEqual([
      "/en/settings/account#change-username",
      "/en/settings/account#change-password",
      "/en/settings/account#delete-account",
    ]);
    expect(subsectionLinks[0]?.attributes("aria-current")).toBeUndefined();
    expect(subsectionLinks[1]?.attributes("aria-current")).toBe("location");
    expect(subsectionLinks[2]?.attributes("aria-current")).toBeUndefined();
    expect(select.props("modelValue")).toMatchObject({
      id: "account",
      name: "Account",
    });
    expect(select.props("selectedName")).toBe("Settings: Account");
    expect(select.props("options")).toEqual([
      {
        icon: "manage_accounts",
        id: "account",
        name: "Account",
      },
      {
        icon: "settings_applications",
        id: "application",
        name: "Application",
      },
      {
        icon: "notifications_settings",
        id: "notifications",
        name: "Notifications",
      },
    ]);
    expect(warnSpy.mock.calls.flat().join(" ")).not.toContain(
      "settings.sections",
    );
  });

  it("shows the container loading state while user settings are saving", async () => {
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const userSettingsStore = useUserSettingsStore();
    const container = wrapper.getComponent(UiContainer);

    expect(container.props("isLoading")).toBe(false);

    userSettingsStore.isSaving = true;
    await wrapper.vm.$nextTick();

    expect(container.props("isLoading")).toBe(true);
    expect(container.attributes("aria-busy")).toBe("true");
    expect(container.get(".content").attributes()).toHaveProperty("inert");

    userSettingsStore.isSaving = false;
  });

  it("navigates from the responsive selector and blocks it while pending", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const select = wrapper.getComponent(UiSelect);
    const application = select
      .props("options")
      .find((option) => option.id === "application");

    select.vm.$emit("selected", application);
    await wrapper.vm.$nextTick();

    expect(navigateToMock).toHaveBeenCalledWith(
      `/en${PATHS.SETTINGS.APPLICATION}`,
    );
    expect(loggerAddMock).toHaveBeenCalledOnce();
    expect(loggerAddMock).toHaveBeenCalledWith("settings.section.select");
    expect(select.props("disabled")).toBe(true);

    select.vm.$emit("selected", application);
    expect(navigateToMock).toHaveBeenCalledTimes(1);
    expect(loggerAddMock).toHaveBeenCalledOnce();

    resolveNavigation?.();
    await vi.waitFor(() => expect(select.props("disabled")).toBe(false));
  });

  it("does not navigate when the active section is selected again", async () => {
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const select = wrapper.getComponent(UiSelect);

    select.vm.$emit("selected", select.props("modelValue"));
    await wrapper.vm.$nextTick();

    expect(navigateToMock).not.toHaveBeenCalled();
    expect(loggerAddMock).not.toHaveBeenCalled();
  });
});
