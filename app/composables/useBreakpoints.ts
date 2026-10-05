import { computed, useWindowSize } from "#imports";

import type { Breakpoints } from "~/types/page/breakpoints";

import pxToRem from "~/utils/page/pxToRem";

const { width } = useWindowSize();

export default function () {
  const active = computed<Breakpoints>(() => {
    const widthInRem = pxToRem(width.value);

    switch (true) {
      case widthInRem >= 80: {
        return "desktop";
      }
      case widthInRem >= 48: {
        return "tablet";
      }
      default: {
        return "mobile";
      }
    }
  });

  const isDesktop = computed(() => active.value === "desktop");
  const isTablet = computed(() => active.value === "tablet");
  const isMobile = computed(() => active.value === "mobile");

  return {
    /**
     * Active window breakpoint resolution
     */
    active,

    isDesktop,
    isTablet,
    isMobile,
  };
}
