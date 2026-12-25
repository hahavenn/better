import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDatePicker from "~/components/ui/DatePicker/UiDatePicker.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

async function mountPicker(
  props: Partial<InstanceType<typeof UiDatePicker>["$props"]> = {},
) {
  const wrapper = await mountSuspended(UiDatePicker, {
    attachTo: document.body,
    props: {
      locale: "en",
      dateFormat: "MM/dd/yyyy",
      label: "Birthday",
      today: "2026-11-22",
      modelValue: "2000-02-29",
      ...props,
    },
  });
  return wrapper;
}

describe("UiDatePicker", () => {
  it("renders a named text input with a word placeholder and exposes focus", async () => {
    const wrapper = await mountPicker();
    const input = wrapper.get<HTMLInputElement>("input");
    expect(input.element.value).toBe("02/29/2000");
    expect(input.attributes("placeholder")).toBe("month/day/year");
    expect(input.attributes("type")).toBe("text");
    wrapper.vm.focus();
    expect(document.activeElement).toBe(input.element);
    expect(wrapper.text()).not.toContain("Date format:");
  });

  it("keeps incomplete text separate from the model and clears through manual entry", async () => {
    const wrapper = await mountPicker();
    const input = wrapper.get("input");
    await input.setValue("12/2");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("inputState")?.at(-1)).toEqual([
      {
        dirty: true,
        valid: false,
      },
    ]);
    expect(wrapper.text()).not.toContain("Invalid");
    await input.setValue("12252001");
    expect(wrapper.get<HTMLInputElement>("input").element.value).toBe(
      "12/25/2001",
    );
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      "2001-12-25",
    ]);
    await input.setValue("");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      null,
    ]);
  });

  it("reports filled invalid fields immediately and ignores unsupported edits", async () => {
    const wrapper = await mountPicker();
    const input = wrapper.get<HTMLInputElement>("input");
    await input.setValue("13");
    expect(wrapper.text()).toContain("Invalid month");
    expect(input.attributes("aria-invalid")).toBe("true");
    await input.setValue("02/30");
    expect(wrapper.text()).toContain("Invalid day");
    await input.setValue("02/29/0000");
    expect(wrapper.text()).toContain("Invalid year");
    await input.setValue("02/29/2000");
    await input.setValue("02/29/20001");
    expect(input.element.value).toBe("02/29/2000");
    await input.setValue("02/a");
    expect(input.element.value).toBe("02/29/2000");
  });

  it("preserves the old format for an unfinished draft and reformats after completion", async () => {
    const wrapper = await mountPicker();
    const input = wrapper.get<HTMLInputElement>("input");
    await input.setValue("12/2");
    await wrapper.setProps({
      dateFormat: "yyyy-MM-dd",
    });
    expect(input.element.value).toBe("12/2");
    expect(input.attributes("placeholder")).toBe("month/day/year");
    await input.setValue("12/25/2001");
    await wrapper.setProps({
      modelValue: "2001-12-25",
    });
    await input.trigger("focusout");
    expect(input.element.value).toBe("2001-12-25");
  });

  it("offers bounded leap-aware day, month and 150-year menus without selected checks", async () => {
    const wrapper = await mountPicker({
      modelValue: null,
    });
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    const selects = wrapper.findAllComponents(UiSelect);
    expect(selects).toHaveLength(3);
    expect(
      selects.every(
        (select) =>
          select.props("hideSelectedCheck") && select.props("listboxFixed"),
      ),
    ).toBe(true);
    expect(selects[0]?.props("options")).toHaveLength(30);
    expect(selects[2]?.props("options")).toHaveLength(150);
    expect(selects[2]?.props("options").at(-1)?.id).toBe("1877");
    selects[1]?.vm.$emit("selected", {
      id: "02",
      name: "February",
    });
    await nextTick();
    expect(selects[0]?.props("options")).toHaveLength(28);
    selects[2]?.vm.$emit("selected", {
      id: "2024",
      name: "2024",
    });
    await nextTick();
    expect(selects[0]?.props("options")).toHaveLength(29);
    expect(wrapper.findAll("[data-calendar-date]")).toHaveLength(42);
    expect(wrapper.text()).not.toContain("Clear date");
  });

  it("renders filled navigation and selected UiButtons and commits a day", async () => {
    const wrapper = await mountPicker({
      min: "2000-02-20",
      max: "2000-03-02",
    });
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    const selected = wrapper.get('[data-calendar-date="2000-02-29"]');
    expect(selected.attributes("aria-pressed")).toBe("true");
    const selectedButton = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.element === selected.element);
    expect(selectedButton?.props()).toMatchObject({
      noBackground: false,
      isActive: true,
    });
    expect(
      wrapper.get('[data-calendar-date="2000-02-19"]').attributes(),
    ).toHaveProperty("disabled");
    const previous = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.attributes("aria-label") === "Previous month");
    expect(previous?.props()).toMatchObject({
      noBackground: false,
      disabled: true,
    });
    await wrapper.get('[data-calendar-date="2000-03-01"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      "2000-03-01",
    ]);
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("false");
    expect(document.activeElement).toBe(
      wrapper.get('button[aria-haspopup="dialog"]').element,
    );
  });

  it("follows the preferred week for headers and Home/End, retains focus after a preference change and closes on Escape", async () => {
    const wrapper = await mountPicker({
      modelValue: "2026-11-22",
      weekStartsOn: "monday",
    });
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    expect(wrapper.findAll("th abbr")[0]?.attributes("title")).toBe("Monday");
    const selected = wrapper.get('[data-calendar-date="2026-11-22"]');
    await selected.trigger("keydown", {
      key: "Home",
    });
    expect(document.activeElement?.getAttribute("data-calendar-date")).toBe(
      "2026-11-16",
    );
    await wrapper.setProps({
      weekStartsOn: "sunday",
    });
    await nextTick();
    expect(document.activeElement?.getAttribute("data-calendar-date")).toBe(
      "2026-11-16",
    );
    await wrapper.get('[data-calendar-date="2026-11-16"]').trigger("keydown", {
      key: "End",
    });
    expect(document.activeElement?.getAttribute("data-calendar-date")).toBe(
      "2026-11-21",
    );
    await wrapper.get('[data-calendar-date="2026-11-21"]').trigger("keydown", {
      key: "Escape",
    });
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("false");
    expect(document.activeElement).toBe(wrapper.get("input").element);
  });

  it("closes and blocks interaction when disabled", async () => {
    const wrapper = await mountPicker();
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    await wrapper.setProps({
      disabled: true,
    });
    expect(wrapper.get("input").attributes()).toHaveProperty("disabled");
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("false");
  });

  it("dismisses the calendar when focus leaves the widget without stealing the next control's focus", async () => {
    const wrapper = await mountPicker();
    const next = document.createElement("button");
    next.textContent = "Next field";
    document.body.append(next);
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    next.focus();
    await nextTick();
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("false");
    expect(document.activeElement).toBe(next);
    next.remove();
  });

  it("retains an older viewed year outside the 150-year shortcut window", async () => {
    const wrapper = await mountPicker({
      modelValue: "0001-01-01",
      max: "2026-11-22",
    });
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    const years = wrapper
      .findAllComponents(UiSelect)
      .find((select) => select.props("label") === "Year");
    expect(years?.props("options")).toHaveLength(151);
    expect(years?.props("options")).toContainEqual(
      expect.objectContaining({
        id: "0001",
      }),
    );
    expect(
      wrapper
        .get('[data-calendar-date="0001-01-01"]')
        .attributes("aria-pressed"),
    ).toBe("true");
    expect(
      wrapper.get('button[aria-label="Previous month"]').attributes(),
    ).toHaveProperty("disabled");
  });

  it("lets a nested select consume Escape before closing the calendar back to its input", async () => {
    const wrapper = await mountPicker();
    await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
    const month = wrapper.get('[role="combobox"][aria-label="Month"]');
    await month.trigger("click");
    await month.trigger("keydown", {
      key: "Escape",
    });
    expect(month.attributes("aria-expanded")).toBe("false");
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("true");
    await month.trigger("keydown", {
      key: "Escape",
    });
    expect(
      wrapper.get('button[aria-haspopup="dialog"]').attributes("aria-expanded"),
    ).toBe("false");
    expect(document.activeElement).toBe(wrapper.get("input").element);
  });
});

it("labels both ends and the interior of a range in either direction", async () => {
  const wrapper = await mountPicker({
    modelValue: "2000-02-28",
    rangeAnchor: "2000-02-26",
  });
  await wrapper.get('button[aria-haspopup="dialog"]').trigger("click");
  expect(
    wrapper.get('[data-calendar-date="2000-02-26"]').attributes("aria-label"),
  ).toContain("other endpoint");
  expect(
    wrapper.get('[data-calendar-date="2000-02-27"]').attributes("aria-label"),
  ).toContain("within selected range");
  await wrapper.setProps({
    modelValue: "2000-02-24",
  });
  expect(
    wrapper.get('[data-calendar-date="2000-02-25"]').attributes("aria-label"),
  ).toContain("within selected range");
  expect(
    wrapper.get('[data-calendar-date="2000-02-27"]').attributes("aria-label"),
  ).not.toContain("within selected range");
});
