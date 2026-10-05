import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";

describe("ProgressBar", () => {
  it("reports and renders its current progress", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        aria: {
          labelledBy: "progress-title",
          valueText: "Two of four complete",
        },
        completed: 2,
        total: 4,
      },
    });
    const progressbar = wrapper.get('[role="progressbar"]');

    expect(progressbar.attributes()).toMatchObject({
      "aria-labelledby": "progress-title",
      "aria-valuemax": "100",
      "aria-valuemin": "0",
      "aria-valuenow": "50.00",
      "aria-valuetext": "Two of four complete",
    });
    expect(wrapper.get(".progress").attributes("style")).toContain(
      "width: 50%",
    );
  });

  it("renders a separator between every pair of cells", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        total: 4,
      },
    });

    expect(wrapper.findAll(".cell")).toHaveLength(3);
    expect(wrapper.findAll(".separator")).toHaveLength(3);
  });

  it("handles an empty total without division by zero", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 0,
        total: 0,
      },
    });

    expect(
      wrapper.get('[role="progressbar"]').attributes("aria-valuenow"),
    ).toBe("0.00");
    expect(wrapper.get(".progress").attributes("style")).toContain("width: 0%");
    expect(wrapper.find(".cell").exists()).toBe(false);
  });

  it("reacts to updated totals", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        total: 2,
      },
    });

    await wrapper.setProps({
      completed: 3,
      total: 4,
    });

    expect(
      wrapper.get('[role="progressbar"]').attributes("aria-valuenow"),
    ).toBe("75.00");
    expect(wrapper.findAll(".cell")).toHaveLength(3);
  });
});
