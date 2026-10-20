import {
  shallowRef,
  unrefElement,
  useScroll,
  type useTemplateRef,
  watch,
} from "#imports";

import useBreakpoints from "./useBreakpoints";

type AccordionElementParams = {
  /** Accordion element */
  accordionEl: ReturnType<typeof useTemplateRef<HTMLElement>>;
  /** Id of accordion element for a11y */
  accordionId: string;
  /** Aria label of accordion element for a11y */
  ariaLabel: string;

  /** Max height of expanded accordion element in rem */
  maxHeight?: number;

  /** Element that toggles accordion expanded state */
  expandToggleEl: ReturnType<typeof useTemplateRef<HTMLElement>>;

  /** Default state of accordion when initialize */
  expanded?: boolean;
};

/**
 * Make element's behavior as accordion element
 *
 * ------
 *
 * @example
 * ```typescript
 * const { expanded, recalculateHeight, scrollToBottom, y } = useAccordionElement({
 *   accordionEl: accordionElRef,
 *   accordionId: `subSteps_${props.step.id}`,
 *   ariaLabel: "sub steps",
 *   maxHeight: 400,
 *   expandToggleEl: stepExpandBtnRef,
 *   expanded: false,
 * })
 * ```
 */
export default function (params: AccordionElementParams) {
  const { accordionEl, accordionId, ariaLabel, maxHeight, expandToggleEl } =
    params;

  const { active } = useBreakpoints();
  const { y } = useScroll(accordionEl, {
    behavior: "smooth",
  });

  function setAccordionEl(expandState?: boolean) {
    const el = unrefElement(accordionEl);

    if (el === null || el === undefined) {
      return;
    }
    if (expandState === undefined) {
      el.style.overflow = "hidden";
      el.setAttribute("aria-label", ariaLabel);
      el.setAttribute("id", accordionId);
    } else {
      // Collapsed content stays in the DOM (max-height: 0), so it must be
      // excluded from tab order and a11y tree until expanded
      el.inert = !expandState;

      if (!expandState) {
        el.style.maxHeight = "0px";
        return;
      }

      // An accordion without an explicit limit should follow its content's
      // natural height. Deriving an exact max height from `scrollHeight` can
      // create overflow after flex redistribution or subpixel rounding
      el.style.maxHeight =
        active.value === "mobile" || maxHeight === undefined
          ? "none"
          : `${maxHeight}rem`;
    }
  }
  function setExpandToggleEl(expandState?: boolean) {
    const el = unrefElement(expandToggleEl);

    if (el === null || el === undefined) {
      return;
    }

    // `aria-controls` is set once and never changes;
    // `aria-expanded` always reflects the actual expand state
    el.setAttribute("aria-controls", accordionId);
    el.setAttribute("aria-expanded", String(expandState ?? expanded.value));
  }

  /**
   * Scroll the accordion content to its very bottom
   *
   * @description
   * Useful when the accordion's end holds an element that must become
   * fully visible, e.g. an input form rendered after the list
   */
  function scrollToBottom() {
    const el = unrefElement(accordionEl);

    if (el === null || el === undefined) {
      return;
    }

    y.value = el.scrollHeight;
  }

  /**
   * Recalculate the expanded accordion's max height from its content
   *
   * @description
   * Re-applies the height based on the current `scrollHeight` — call it
   * after the accordion's content changes (e.g. a form is shown or list
   * items are added) so the height stays content-based without an inner
   * scrollbar. Does nothing while the accordion is collapsed
   */
  function recalculateHeight() {
    if (expanded.value) {
      setAccordionEl(true);
    }
  }

  const expanded = shallowRef(Boolean(params.expanded));
  watch(
    [
      expanded,
      active,
    ],
    ([expandedNew]) => {
      setAccordionEl(expandedNew);
      setExpandToggleEl(expandedNew);
    },
    {
      immediate: true,
    },
  );

  /* watch for elements and init their behavior when elements are mounted */
  watch(accordionEl, (v) => v !== null && setAccordionEl(expanded.value));
  watch(expandToggleEl, (v) => v !== null && setExpandToggleEl(expanded.value));

  /* init setting */
  setAccordionEl();
  setExpandToggleEl();

  return {
    /**
     * Reactive expand state of accordion element.
     * Can be used to manually set set needed state
     */
    expanded,

    /**
     * Recalculate the expanded accordion's max height from its content.
     * See the internal `recalculateHeight` function
     */
    recalculateHeight,

    /**
     * Scroll the accordion content to its very bottom.
     * See the internal `scrollToBottom` function
     */
    scrollToBottom,

    /** Y-scroll position */
    y,
  };
}
