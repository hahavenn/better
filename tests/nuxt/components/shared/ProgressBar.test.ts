import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";

const { reducedMotion } = vi.hoisted(() => ({
  reducedMotion: {
    __v_isRef: true,
    value: false,
  },
}));

vi.mock("~/composables/useReducedMotion.ts", () => ({
  default: () => reducedMotion,
}));

describe("ProgressBar", () => {
  beforeEach(() => {
    reducedMotion.value = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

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

  it.each([
    {
      completed: 0,
      total: -1,
    },
    {
      completed: 1,
      total: 1.5,
    },
    {
      completed: -1,
      total: 2,
    },
    {
      completed: 1.5,
      total: 2,
    },
    {
      completed: 3,
      total: 2,
    },
    {
      completed: 0,
      total: Number.NaN,
    },
    {
      completed: Number.POSITIVE_INFINITY,
      total: 2,
    },
  ])(
    "diagnoses and safely renders invalid values $completed/$total",
    async ({ completed, total }) => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);
      const wrapper = await mountSuspended(ProgressBar, {
        props: {
          completed,
          confetti: true,
          total,
        },
      });
      const valueNow = Number(
        wrapper.get('[role="progressbar"]').attributes("aria-valuenow"),
      );

      expect(consoleError).toHaveBeenCalledWith(
        "[ProgressBar] Invalid progress values. Expected finite non-negative integers with completed less than or equal to total.",
        {
          completed,
          total,
        },
      );
      expect(valueNow).toBeGreaterThanOrEqual(0);
      expect(valueNow).toBeLessThanOrEqual(100);
      expect(wrapper.find(".confetti").exists()).toBe(false);
    },
  );

  it("launches and cleans up confetti when valid progress becomes complete", async () => {
    vi.useFakeTimers();
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        confetti: true,
        total: 2,
      },
    });

    await wrapper.setProps({
      completed: 2,
    });

    expect(wrapper.get(".confetti").attributes("aria-hidden")).toBe("true");
    expect(wrapper.findAll(".confetti_particle")).toHaveLength(72);
    expect(wrapper.findAll(".confetti_particle-mobile")).toHaveLength(48);
    expect(wrapper.findAll(".confetti_particle-tablet")).toHaveLength(24);

    await vi.advanceTimersByTimeAsync(1400);

    expect(wrapper.find(".confetti").exists()).toBe(false);
  });

  it("does not launch confetti for an initial completion", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 2,
        confetti: true,
        total: 2,
      },
    });

    expect(wrapper.find(".confetti").exists()).toBe(false);
  });

  it("does not launch disabled confetti or celebrate a later prop opt-in", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        confetti: false,
        total: 2,
      },
    });

    await wrapper.setProps({
      completed: 2,
    });
    expect(wrapper.find(".confetti").exists()).toBe(false);

    await wrapper.setProps({
      confetti: true,
    });

    expect(wrapper.find(".confetti").exists()).toBe(false);
  });

  it("can launch a new burst after progress becomes incomplete", async () => {
    vi.useFakeTimers();
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        confetti: true,
        total: 2,
      },
    });

    await wrapper.setProps({
      completed: 2,
    });
    const firstBurst = wrapper.get(".confetti").element;
    await wrapper.setProps({
      completed: 1,
    });
    await wrapper.setProps({
      completed: 2,
    });

    expect(wrapper.get(".confetti").element).not.toBe(firstBurst);
  });

  it("does not create confetti when effective reduced motion is enabled", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        confetti: true,
        total: 2,
      },
    });
    reducedMotion.value = true;

    await wrapper.setProps({
      completed: 2,
    });

    expect(wrapper.find(".confetti").exists()).toBe(false);
  });
  it("renders large byte counts continuously and exposes an explicit accessible label", async () => {
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 250_000_000,
        total: 1_000_000_000,
        segmented: false,
        gradient: "neutral",
        animated: true,
        aria: {
          label: "original.bin",
        },
      },
    });
    expect(wrapper.findAll(".separator")).toHaveLength(0);
    expect(wrapper.get('[role="progressbar"]').attributes()).toMatchObject({
      "aria-label": "original.bin",
      "aria-valuenow": "25.00",
    });
    expect(wrapper.get(".progress").classes()).toContain("animated");
    expect(wrapper.get('[role="progressbar"]').classes()).toContain(
      "loading_gradient-neutral",
    );
    await wrapper.setProps({
      animated: false,
    });
    expect(wrapper.get(".progress").classes()).not.toContain("animated");
    wrapper.unmount();
  });

  it("respects reduced motion for gradient animation", async () => {
    reducedMotion.value = true;
    const wrapper = await mountSuspended(ProgressBar, {
      props: {
        completed: 1,
        total: 2,
        segmented: false,
        gradient: 1,
        animated: true,
      },
    });
    expect(wrapper.get(".progress").classes()).not.toContain("animated");
    expect(
      wrapper.get('[role="progressbar"]').attributes("aria-valuenow"),
    ).toBe("50.00");
    wrapper.unmount();
  });
});
