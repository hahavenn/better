import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiTutorial from "~/components/ui/Tutorial/UiTutorial.vue";

const FIRST_STEP: UiTutorialStep = {
  description: "Use the first control.",
  id: "first",
  target: "first-target",
  title: "First step",
};
const SECOND_STEP: UiTutorialStep = {
  description: "Use the second control.",
  id: "second",
  target: "second-target",
  title: "Second step",
};

function addVisibleTarget(
  target: string,
  tagName: "button" | "form" = "button",
): HTMLElement {
  const element = document.createElement(tagName);
  const rect = new DOMRect(100, 100, 120, 40);
  const clientRects = Object.assign(
    [
      rect,
    ],
    {
      item: (index: number) => (index === 0 ? rect : null),
    },
  );
  element.dataset["tutorialTarget"] = target;
  element.getBoundingClientRect = () => rect;
  element.getClientRects = () => clientRects;
  document.body.append(element);
  return element;
}

beforeEach(() => {
  Object.defineProperty(document.documentElement, "clientWidth", {
    configurable: true,
    value: 1024,
  });
  Object.defineProperty(globalThis, "innerHeight", {
    configurable: true,
    value: 768,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("UiTutorial", () => {
  it("keeps Close transparent neutral and Next/Finish filled with the thematic palette", async () => {
    addVisibleTarget(FIRST_STEP.target);
    addVisibleTarget(SECOND_STEP.target);
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UiTutorial, {
      global: {
        provide: theme.provide,
      },
      props: {
        modelValue: true,
        steps: [
          FIRST_STEP,
          SECOND_STEP,
        ],
      },
    });
    await vi.waitFor(() => {
      expect(wrapper.findAllComponents(UiButton)).toHaveLength(2);
    });
    const [close, next] = wrapper.findAllComponents(UiButton);
    expect(close?.props()).toMatchObject({
      palette: "neutral",
      noBackground: true,
      noBorder: false,
      useThematicPalette: false,
    });
    expect(next?.props()).toMatchObject({
      noBackground: false,
      noBorder: false,
      useThematicPalette: true,
    });
    expect(next?.attributes("aria-label")).toBe("Next");
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(close?.props()).toMatchObject({
      palette: "neutral",
      noBackground: true,
      useThematicPalette: false,
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("forest");
    await next?.trigger("click");
    await vi.waitFor(() => {
      expect(
        document.body.querySelector('button[aria-label="Finish"]'),
      ).not.toBeNull();
    });
    const finish = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.attributes("aria-label") === "Finish");
    expect(finish?.props()).toMatchObject({
      noBackground: false,
      noBorder: false,
      useThematicPalette: true,
    });
    await finish?.trigger("click");
    expect(wrapper.emitted("complete")).toHaveLength(1);
    wrapper.unmount();
  });

  it("renders a resolved target, announces the step and advances after its real click", async () => {
    const firstTarget = addVisibleTarget(FIRST_STEP.target);
    addVisibleTarget(SECOND_STEP.target);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            advanceOnTargetClick: true,
          },
          SECOND_STEP,
        ],
      },
    });

    await vi.waitFor(() => {
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("First step");
    });
    expect(firstTarget.dataset["tutorialActive"]).toBe("true");
    expect(
      document.body.querySelector('[aria-live="polite"]')?.textContent,
    ).toContain("Step 1 of 2. First step. Use the first control.");

    firstTarget.click();
    await vi.waitFor(() => {
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("Second step");
    });
    expect(firstTarget.hasAttribute("data-tutorial-active")).toBe(false);
    wrapper.unmount();
  });

  it("disables Next until the consumer permits it without activating the target", async () => {
    const target = addVisibleTarget(FIRST_STEP.target);
    addVisibleTarget(SECOND_STEP.target);
    const click = vi.fn();
    target.addEventListener("click", click);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            nextAction: "none",
            nextDisabled: true,
          },
          SECOND_STEP,
        ],
      },
    });
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('button[aria-label="Next"]'),
      ).not.toBeNull(),
    );
    const next = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Next"]',
    );
    expect(next?.disabled).toBe(true);
    next?.click();
    await flushPromises();
    expect(
      document.body.querySelector('[role="dialog"]')?.textContent,
    ).toContain("First step");
    expect(click).not.toHaveBeenCalled();
    await wrapper.setProps({
      steps: [
        {
          ...FIRST_STEP,
          nextAction: "none",
          nextDisabled: false,
        },
        SECOND_STEP,
      ],
    });
    await vi.waitFor(() =>
      expect(
        document.body.querySelector<HTMLButtonElement>(
          'button[aria-label="Next"]',
        )?.disabled,
      ).toBe(false),
    );
    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("Second step"),
    );
    expect(click).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("activates the real target from Next without double advancement", async () => {
    const firstTarget = addVisibleTarget(FIRST_STEP.target);
    addVisibleTarget(SECOND_STEP.target);
    const clickListener = vi.fn();
    firstTarget.addEventListener("click", clickListener);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            advanceOnTargetClick: true,
          },
          SECOND_STEP,
        ],
      },
    });
    await flushPromises();

    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();

    await vi.waitFor(() => {
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("Second step");
    });
    expect(clickListener).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it("waits for an explicit asynchronous confirmation", async () => {
    const form = addVisibleTarget(FIRST_STEP.target, "form");
    const submit = document.createElement("button");
    submit.type = "submit";
    const clickListener = vi.fn((event: Event) => event.preventDefault());
    submit.addEventListener("click", clickListener);
    form.append(submit);
    addVisibleTarget(SECOND_STEP.target);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            nextAction: "activate-and-wait",
          },
          SECOND_STEP,
        ],
      },
    });
    await flushPromises();

    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Next"]')
      ?.click();
    await flushPromises();

    expect(clickListener).toHaveBeenCalledOnce();
    expect(
      document.body.querySelector('[role="dialog"]')?.textContent,
    ).toContain("First step");

    wrapper.vm.advanceFrom(FIRST_STEP.id);
    await vi.waitFor(() => {
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("Second step");
    });
    wrapper.unmount();
  });

  it("closes after an external action collapses a dropdown opened by the tutorial", async () => {
    const trigger = addVisibleTarget(FIRST_STEP.target);
    const panel = document.createElement("div");
    const outside = document.createElement("button");
    panel.id = "tutorial-panel";
    trigger.setAttribute("aria-controls", panel.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", () => {
      trigger.setAttribute("aria-expanded", "true");
    });
    document.body.append(panel, outside);
    addVisibleTarget(SECOND_STEP.target);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            advanceOnTargetClick: true,
          },
          SECOND_STEP,
        ],
      },
    });
    await flushPromises();

    trigger.click();
    await vi.waitFor(() => {
      expect(
        document.body.querySelector('[role="dialog"]')?.textContent,
      ).toContain("Second step");
    });
    outside.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
      }),
    );
    await flushPromises();

    expect(wrapper.emitted("close")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toContainEqual([
      false,
    ]);
    wrapper.unmount();
  });

  it("closes when external focus loss removes a configured form target", async () => {
    const form = addVisibleTarget(FIRST_STEP.target, "form");
    const outside = document.createElement("button");
    document.body.append(outside);
    form.addEventListener("focusout", () => {
      form.remove();
    });
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            closeOnTargetBlur: true,
          },
        ],
      },
    });
    await flushPromises();

    form.dispatchEvent(
      new FocusEvent("focusout", {
        bubbles: true,
        relatedTarget: outside,
      }),
    );
    await flushPromises();

    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
  });

  it("reports a missing required target and skips a missing optional target", async () => {
    addVisibleTarget(SECOND_STEP.target);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            optional: true,
          },
          SECOND_STEP,
        ],
      },
    });

    await vi.waitFor(
      () => {
        expect(
          document.body.querySelector('[role="dialog"]')?.textContent,
        ).toContain("Second step");
      },
      {
        timeout: 1000,
      },
    );
    wrapper.unmount();

    const errorWrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          FIRST_STEP,
        ],
        targetTimeout: 1,
      },
    });
    await vi.waitFor(
      () => {
        expect(errorWrapper.emitted("error")).toEqual([
          [
            {
              stepId: FIRST_STEP.id,
              target: FIRST_STEP.target,
            },
          ],
        ]);
      },
      {
        timeout: 1000,
      },
    );
    errorWrapper.unmount();
  });
  it.each([
    "close",
    "unmount",
  ])(
    "cancels target polling on %s and ignores late targets",
    async (boundary) => {
      const wrapper = await mountSuspended(UiTutorial, {
        props: {
          modelValue: false,
          steps: [
            FIRST_STEP,
          ],
        },
      });
      vi.useFakeTimers();
      await wrapper.setProps({
        modelValue: true,
      });
      expect(vi.getTimerCount()).toBeGreaterThan(0);
      if (boundary === "close") {
        await wrapper.setProps({
          modelValue: false,
        });
      } else {
        wrapper.unmount();
      }
      await flushPromises();
      expect(vi.getTimerCount()).toBe(0);
      const target = addVisibleTarget(FIRST_STEP.target);
      await vi.advanceTimersByTimeAsync(3000);
      expect(target.hasAttribute("data-tutorial-active")).toBe(false);
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
      expect(wrapper.emitted("error")).toBeUndefined();
      if (boundary === "close") {
        wrapper.unmount();
      }
    },
  );

  it("cancels an obsolete target wait when the steps change and releases its animation frame", async () => {
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: false,
        steps: [
          FIRST_STEP,
        ],
      },
    });
    vi.useFakeTimers();
    const frame = vi
      .spyOn(globalThis, "requestAnimationFrame")
      .mockReturnValue(123);
    const cancel = vi.spyOn(globalThis, "cancelAnimationFrame");
    await wrapper.setProps({
      modelValue: true,
    });
    const target = addVisibleTarget(SECOND_STEP.target);
    await wrapper.setProps({
      steps: [
        SECOND_STEP,
      ],
    });
    await flushPromises();
    expect(target.getAttribute("data-tutorial-active")).toBe("true");
    expect(frame).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3000);
    expect(wrapper.emitted("error")).toBeUndefined();
    wrapper.unmount();
    expect(cancel).toHaveBeenCalledWith(123);
    expect(target.hasAttribute("data-tutorial-active")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("does not queue a late target-click advancement after unmount", async () => {
    const target = addVisibleTarget(FIRST_STEP.target);
    addVisibleTarget(SECOND_STEP.target);
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: true,
        steps: [
          {
            ...FIRST_STEP,
            advanceOnTargetClick: true,
          },
          SECOND_STEP,
        ],
      },
    });
    await vi.waitFor(() =>
      expect(target.getAttribute("data-tutorial-active")).toBe("true"),
    );
    vi.useFakeTimers();
    target.click();
    wrapper.unmount();
    await flushPromises();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("completes without error when the final optional target is hidden", async () => {
    const wrapper = await mountSuspended(UiTutorial, {
      props: {
        modelValue: false,
        steps: [
          {
            ...FIRST_STEP,
            optional: true,
            nextAction: "none",
          },
        ],
      },
    });
    vi.useFakeTimers();
    await wrapper.setProps({
      modelValue: true,
    });
    await vi.advanceTimersByTimeAsync(400);
    expect(wrapper.emitted("complete")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
