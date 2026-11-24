/**
 * Profile entry editing and presentation.
 *
 * @module-tag profile
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import ProfileEntryList from "~/components/profile/ProfileEntryList.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("ProfileEntryList", () => {
  it.each([
    "emails",
    "phones",
    "links",
  ] as const)(
    "hides blank %s rows and renders arbitrary values as literal links",
    async (kind) => {
      const wrapper = await mountSuspended(ProfileEntryList, {
        props: {
          kind,
          title: "Entries",
          editing: false,
          errors: {},
          modelValue: [
            {
              label: "Hidden",
              value: " \n ",
            },
            {
              label: "Named",
              value: "not a real address",
            },
            {
              label: null,
              value: "second value",
            },
          ],
        },
      });
      expect(wrapper.get("h3").text()).toBe("Entries");
      expect(wrapper.text()).not.toContain("Hidden");
      expect(wrapper.get("strong").text()).toBe("Named:");
      const anchors = wrapper.findAll("a");
      expect(anchors).toHaveLength(2);
      expect(anchors[0]?.attributes("href")).toBe(
        `${
          {
            emails: "mailto:",
            phones: "tel:",
            links: "",
          }[kind]
        }not a real address`,
      );
      expect(anchors[0]?.attributes("data-action-log")).toBe(
        `profile.${kind}.open`,
      );
      if (kind === "links") {
        expect(anchors[0]?.attributes()).toMatchObject({
          target: "_blank",
          rel: "noopener noreferrer",
        });
      } else {
        expect(
          wrapper.findAllComponents(UiIcon).map((icon) => icon.props("icon")),
        ).toEqual([
          kind === "emails" ? "mail" : "call",
          kind === "emails" ? "mail" : "call",
        ]);
      }
      expect(wrapper.find("input").exists()).toBe(false);
    },
  );

  it("keeps blank editor rows, plain unconstrained value inputs and semantic add/remove actions", async () => {
    const wrapper = await mountSuspended(ProfileEntryList, {
      attachTo: document.body,
      props: {
        kind: "emails",
        title: "Email addresses",
        editing: true,
        errors: {},
        modelValue: [],
      },
    });
    await wrapper
      .get('[data-action-log="profile.emails.add"]')
      .trigger("click");
    const inputs = wrapper.findAll("input");
    expect(inputs).toHaveLength(2);
    expect(wrapper.findAll("label").map((label) => label.text())).toEqual([
      "Name",
      "Email",
    ]);
    expect(document.activeElement).toBe(inputs[0]?.element);
    expect(inputs[1]?.attributes("type")).toBe("text");
    expect(inputs[1]?.attributes()).not.toHaveProperty("required");
    expect(inputs[1]?.attributes()).not.toHaveProperty("maxlength");
    await inputs[0]?.setValue("Personal");
    await inputs[1]?.setValue("arbitrary");
    expect(wrapper.emitted("update:modelValue")?.at(-1)?.[0]).toEqual([
      {
        label: "Personal",
        value: "arbitrary",
      },
    ]);
    const remove = wrapper.get('[data-action-log="profile.emails.remove"]');
    expect(remove.attributes("aria-label")).toContain("Delete entry 1");
    await remove.trigger("click");
    expect(wrapper.findAll("input")).toHaveLength(0);
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="profile.emails.add"]').element,
    );
  });

  it("focuses the successor after removing a row and bounds additions", async () => {
    const wrapper = await mountSuspended(ProfileEntryList, {
      attachTo: document.body,
      props: {
        kind: "phones",
        title: "Phone numbers",
        editing: true,
        errors: {},
        modelValue: Array.from(
          {
            length: 10,
          },
          (_, i) => ({
            label: null,
            value: String(i),
          }),
        ),
      },
    });
    expect(
      wrapper.get('[data-action-log="profile.phones.add"]').attributes(),
    ).toHaveProperty("disabled");
    await wrapper
      .findAll('[data-action-log="profile.phones.remove"]')[0]
      ?.trigger("click");
    expect(wrapper.findAll("input")).toHaveLength(18);
    expect(document.activeElement).toBe(wrapper.findAll("input")[0]?.element);
    expect(
      wrapper.get('[data-action-log="profile.phones.add"]').attributes(),
    ).not.toHaveProperty("disabled");
  });
  it("themes entry editing while preserving the fixed red removal action", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(ProfileEntryList, {
      global: {
        provide: theme.provide,
      },
      props: {
        kind: "emails",
        title: "Emails",
        editing: true,
        errors: {},
        modelValue: [
          {
            label: "Work",
            value: "person@example.com",
          },
        ],
      },
    });
    const buttons = wrapper.findAllComponents(UiButton);
    const remove = buttons.find(
      (button) =>
        button.attributes("data-action-log") === "profile.emails.remove",
    );
    const add = buttons.find(
      (button) => button.attributes("data-action-log") === "profile.emails.add",
    );
    expect(remove?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
      noBackground: true,
    });
    expect(add?.props("useThematicPalette")).toBe(true);
    expect(
      wrapper
        .findAllComponents(UiInput)
        .every((input) => input.props("useThematicPalette")),
    ).toBe(true);
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(remove?.getComponent(UiIcon).props("palette")).toBe("red");
    expect(
      wrapper.findAll("input").map((input) => input.element.value),
    ).toEqual([
      "Work",
      "person@example.com",
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
