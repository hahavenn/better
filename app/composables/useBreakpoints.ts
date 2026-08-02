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

  return {
    /**
     * Active window breakpoint resolution
     */
    active,
  };
}
