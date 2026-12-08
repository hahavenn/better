import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";

import UiSlider from "~/components/ui/Slider/UiSlider.vue";

afterEach(() => {
  document.body.innerHTML = "";
});
describe("UiSlider", () => {
  it.each([
    "default",
    "tapered",
  ] as const)(
    "exposes numeric input and completion separately for %s",
    async (variant) => {
      const wrapper = await mountSuspended(UiSlider, {
        props: {
          label: "Thickness",
          background: "red",
          modelValue: 12,
          min: 1,
          max: 50,
          step: 1,
          variant,
          valueText: "12 pixels",
        },
        attrs: {
          id: "thickness",
          "data-action-log": "editor.thickness",
        },
      });
      const input = wrapper.get<HTMLInputElement>('input[type="range"]');
      expect(input.attributes()).toMatchObject({
        "aria-label": "Thickness",
        "aria-valuetext": "12 pixels",
        id: "thickness",
        min: "1",
        max: "50",
        step: "1",
        "data-action-log": "editor.thickness",
      });
      input.element.value = "20";
      await input.trigger("input");
      expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
        20,
      ]);
      expect(wrapper.emitted("change")).toBeUndefined();
      await input.trigger("change");
      expect(wrapper.emitted("change")?.at(-1)).toEqual([
        20,
      ]);
      wrapper.unmount();
    },
  );
  it("ignores synthetic input and wheel while disabled", async () => {
    const wrapper = await mountSuspended(UiSlider, {
      props: {
        label: "Opacity",
        background: "red",
        modelValue: 40,
        disabled: true,
      },
    });
    const input = wrapper.get<HTMLInputElement>("input");
    input.element.value = "60";
    await input.trigger("input");
    await input.trigger("change");
    await input.trigger("wheel", {
      deltaY: -10,
    });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("change")).toBeUndefined();
    wrapper.unmount();
  });
  it("lets browser zoom and zero wheel events pass through", async () => {
    const wrapper = await mountSuspended(UiSlider, {
      props: {
        label: "Angle",
        background: "gray",
        modelValue: 0,
        min: -180,
        max: 180,
      },
    });
    for (const options of [
      {
        deltaX: 0,
        deltaY: 0,
      },
      {
        deltaX: 0,
        deltaY: -10,
        ctrlKey: true,
      },
    ]) {
      const event = new Event("wheel", {
        cancelable: true,
        bubbles: true,
      });
      Object.defineProperties(
        event,
        Object.fromEntries(
          Object.entries({
            ...options,
            ctrlKey: "ctrlKey" in options && options.ctrlKey,
          }).map(([key, value]) => [
            key,
            {
              value,
            },
          ]),
        ),
      );
      wrapper.get("input").element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(wrapper.emitted("change")).toBeUndefined();
    wrapper.unmount();
  });
});
