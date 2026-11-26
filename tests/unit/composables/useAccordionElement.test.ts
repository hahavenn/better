import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, shallowRef } from "vue";

const active = shallowRef<"desktop" | "mobile" | "tablet">("desktop");
const scrollY = shallowRef(0);

vi.mock("#imports", async () => ({
  ...(await vi.importActual<typeof import("vue")>("vue")),
  unrefElement: <T>(value: { value: T }) => value.value,
  useScroll: () => ({
    y: scrollY,
  }),
}));

vi.mock("~~/app/composables/useBreakpoints.js", () => ({
  default: () => ({
    active,
  }),
}));

vi.mock("~~/app/utils/page/pxToRem", () => ({
  default: (pixels: number) => pixels / 16,
}));

import useAccordionElement from "~~/app/composables/useAccordionElement.js";

function createElement(scrollHeight = 320) {
  const attributes = new Map<string, string>();

  const element = {
    attributes,
    inert: false,
    scrollHeight,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    style: {
      maxHeight: "",
      overflow: "",
    },
  };
  // The isolated DOM mock implements only the members used by the composable.
  return element as typeof element & HTMLElement;
}

describe("useAccordionElement", () => {
  beforeEach(() => {
    active.value = "desktop";
    scrollY.value = 0;
  });

  it("initializes accessibility attributes and collapsed state", () => {
    const accordion = createElement();
    const toggle = createElement();
    const result = useAccordionElement({
      accordionEl: shallowRef(accordion),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(toggle),
    });

    expect(result.expanded.value).toBe(false);
    expect(accordion.attributes.get("id")).toBe("notes");
    expect(accordion.attributes.get("aria-label")).toBe("Notes");
    expect(accordion.style.overflow).toBe("hidden");
    expect(accordion.style.maxHeight).toBe("0px");
    expect(accordion.inert).toBe(true);
    expect(toggle.attributes.get("aria-controls")).toBe("notes");
    expect(toggle.attributes.get("aria-expanded")).toBe("false");
  });

  it("expands to the configured desktop height and updates the toggle", async () => {
    const accordion = createElement();
    const toggle = createElement();
    const result = useAccordionElement({
      accordionEl: shallowRef(accordion),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(toggle),
      maxHeight: 30,
    });

    result.expanded.value = true;
    await nextTick();

    expect(accordion.style.maxHeight).toBe("30rem");
    expect(accordion.inert).toBe(false);
    expect(toggle.attributes.get("aria-expanded")).toBe("true");
  });

  it("uses natural height on mobile and reacts to breakpoint changes", async () => {
    const accordion = createElement(320);
    const result = useAccordionElement({
      accordionEl: shallowRef(accordion),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(createElement()),
      expanded: true,
      maxHeight: 30,
    });

    active.value = "mobile";
    await nextTick();

    expect(result.expanded.value).toBe(true);
    expect(accordion.style.maxHeight).toBe("none");
  });

  it("recalculates an expanded height and scrolls to the bottom", () => {
    const accordion = createElement(160);
    const result = useAccordionElement({
      accordionEl: shallowRef(accordion),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(createElement()),
      expanded: true,
    });

    accordion.scrollHeight = 480;
    result.recalculateHeight();
    result.scrollToBottom();

    expect(accordion.style.maxHeight).toBe("none");
    expect(result.y.value).toBe(480);
  });

  it("does not constrain expanded content when no maximum is configured", () => {
    const accordion = createElement();
    Object.defineProperty(accordion, "scrollHeight", {
      configurable: true,
      get: () => {
        throw new Error("scrollHeight must not be read while expanding");
      },
    });
    const result = useAccordionElement({
      accordionEl: shallowRef(accordion),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(createElement()),
      expanded: true,
    });
    result.recalculateHeight();

    expect(accordion.style.maxHeight).toBe("none");
  });

  it("safely handles refs whose elements are not mounted", () => {
    const result = useAccordionElement({
      accordionEl: shallowRef(null),
      accordionId: "notes",
      ariaLabel: "Notes",
      expandToggleEl: shallowRef(null),
    });

    result.recalculateHeight();
    result.scrollToBottom();

    expect(result.y.value).toBe(0);
  });
});
