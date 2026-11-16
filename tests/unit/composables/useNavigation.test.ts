import { beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import { createMemoryHistory, createRouter, type Router } from "vue-router";

const { navigateToMock } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
}));
let router: Router;
const route = reactive({
  fullPath: "",
});

vi.mock("#imports", () => ({
  navigateTo: navigateToMock,
  useRoute: () => route,
  useRouter: () => router,
}));

import useNavigation from "~~/app/composables/useNavigation.js";

describe("useNavigation", () => {
  beforeEach(async () => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/page",
          name: "page",
          component: {},
        },
        {
          path: "/other",
          name: "other",
          component: {},
        },
      ],
    });
    router.afterEach((destination) => {
      route.fullPath = destination.fullPath;
    });
    await router.push("/page?tab=a#one");
  });

  it("selects before navigating and exposes pending state until completion", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const controller = useNavigation();
    const calls: string[] = [];
    const transition = controller.navigate("/other?tab=b#two", {
      onSelect: () => calls.push("select"),
      beforeNavigate: (destination) => {
        expect(controller.isNavigating.value).toBe(true);
        expect(destination.fullPath).toBe("/other?tab=b#two");
        calls.push("navigate");
      },
    });

    expect(calls).toEqual([
      "select",
      "navigate",
    ]);
    expect(controller.isNavigating.value).toBe(true);
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith("/other?tab=b#two");
    resolveNavigation?.();
    await transition;
    expect(controller.isNavigating.value).toBe(false);
  });

  it("ignores repeat selections while pending, including their hooks", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const controller = useNavigation();
    const pending = controller.navigate("/other");
    const onSelect = vi.fn();
    const beforeNavigate = vi.fn();
    await controller.navigate("/page#two", {
      onSelect,
      beforeNavigate,
    });

    expect(navigateToMock).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
    expect(beforeNavigate).not.toHaveBeenCalled();
    resolveNavigation?.();
    await pending;
  });

  it("closes an already current selection without starting a transition", async () => {
    const controller = useNavigation();
    const onSelect = vi.fn();
    const beforeNavigate = vi.fn();
    await controller.navigate(
      {
        path: "/page",
        query: {
          tab: "a",
        },
        hash: "#one",
      },
      {
        onSelect,
        beforeNavigate,
      },
    );

    expect(onSelect).toHaveBeenCalledOnce();
    expect(beforeNavigate).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();
    expect(controller.isNavigating.value).toBe(false);
  });

  it.each([
    "/page?tab=b#one",
    "/page?tab=a#two",
    "#two",
  ])("preserves the complete destination %s", async (destination) => {
    const controller = useNavigation();
    await controller.navigate(destination);
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith(destination);
  });

  it("resolves named destinations for current-address checks", async () => {
    const controller = useNavigation();
    await controller.navigate({
      name: "page",
      query: {
        tab: "a",
      },
      hash: "#one",
    });
    expect(navigateToMock).not.toHaveBeenCalled();
    await controller.navigate({
      name: "other",
      hash: "#details",
    });
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith({
      name: "other",
      hash: "#details",
    });
  });

  it("allows navigation again after an aborted transition", async () => {
    navigateToMock.mockResolvedValue(false);
    const controller = useNavigation();
    await controller.navigate("/other");
    expect(controller.isNavigating.value).toBe(false);
    await controller.navigate("/other#two");
    expect(navigateToMock).toHaveBeenCalledTimes(2);
  });

  it("propagates rejected transitions after clearing pending state", async () => {
    const failure = new Error("Navigation failed");
    navigateToMock.mockRejectedValueOnce(failure);
    const controller = useNavigation();
    await expect(controller.navigate("/other")).rejects.toThrow(failure);
    expect(controller.isNavigating.value).toBe(false);
    await controller.navigate("/other#two");
    expect(navigateToMock).toHaveBeenCalledTimes(2);
  });

  it("clears pending state if the feature hook throws before navigation", async () => {
    const failure = new Error("Hook failed");
    const controller = useNavigation();
    await expect(
      controller.navigate("/other", {
        beforeNavigate: () => {
          throw failure;
        },
      }),
    ).rejects.toThrow(failure);
    expect(controller.isNavigating.value).toBe(false);
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("keeps independently created controllers isolated", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const first = useNavigation();
    const second = useNavigation();
    const pending = first.navigate("/other");
    expect(second.isNavigating.value).toBe(false);
    await second.navigate("/other#two");
    expect(first.isNavigating.value).toBe(true);
    expect(second.isNavigating.value).toBe(false);
    expect(navigateToMock).toHaveBeenCalledTimes(2);
    resolveNavigation?.();
    await pending;
  });
});
