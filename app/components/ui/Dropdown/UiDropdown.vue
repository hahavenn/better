<template>
  <div
    class="ui_dropdown"
    ref="rootRef"
  >
    <slot
      name="trigger"
      :open="open"
      :panel-id="panelId"
      :toggle="toggle"
    ></slot>

    <UiTransitionFade>
      <div
        class="dropdown_panel"
        v-if="open"
        ref="panelRef"
        :aria-busy="isVisualLoading"
        :class="{
          loading_outline: isVisualLoading,
          [`loading_gradient-${activeGradientType}`]: isVisualLoading,
        }"
        :id="panelId"
        :style="panelStyle"
      >
        <UiCustomScroll palette="neutral">
          <div
            class="content"
            :inert="props.isLoading"
          >
            <slot></slot>
          </div>
        </UiCustomScroll>

        <span
          class="a11y_visible"
          role="status"
          >{{
            isVisualLoading ? $t("common.loading") : ""
          }}</span
        >
      </div>
    </UiTransitionFade>
  </div>
</template>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { onClickOutside, useEventListener, useId } from "#imports";

import type { UiDropdownProps } from "./types.js";

import { LOADING_MIN_DURATION } from "~/constants/loading/minDuration.ts";

import useLoadingGradient from "~/composables/useLoadingGradient.ts";
import useMinLoadingDuration from "~/composables/useMinLoadingDuration.ts";

import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";

const props = withDefaults(defineProps<UiDropdownProps>(), {
  outsideClose: true,
  align: "left",
  side: "bottom",
});
const emit = defineEmits<{
  openChange: [
    open: boolean,
  ];
}>();

const rootRef = useTemplateRef<HTMLElement>("rootRef");
const panelRef = useTemplateRef<HTMLElement>("panelRef");
const panelId = useId();

const open = defineModel<boolean>("open", {
  default: false,
});

const isLoading = computed(() => props.isLoading);
const isVisualLoading = useMinLoadingDuration(isLoading, LOADING_MIN_DURATION);
const activeGradientType = useLoadingGradient(() => isVisualLoading.value);

const panelWidth = shallowRef("var(--s-18)");

const panelStyle = shallowRef<Record<string, string>>({});

let isPanelPointerDown = false;
let viewportWidth: number | null = null;

// Fixed-position offsets use the layout viewport without a classic desktop
// scrollbar. `innerWidth` includes that scrollbar and shifts right-aligned
// panels left by its width
onMounted(() => {
  viewportWidth = document.documentElement.clientWidth;
});

/**
 * CSS properties whose non-default values turn an element into a
 * containing block for fixed-position descendants
 */
const CONTAINING_BLOCK_PROPERTIES = [
  "transform",
  "translate",
  "rotate",
  "scale",
  "perspective",
  "filter",
  "backdrop-filter",
  "will-change",
  "contain",
  "container-type",
  "content-visibility",
] as const;

const WILL_CHANGE_CONTAINING_BLOCK_REGEX = /transform|perspective|filter/;

const CONTAIN_CONTAINING_BLOCK_REGEX = /paint|layout|strict|content/;

/**
 * Check if a computed style value turns the element into a containing
 * block for fixed-position descendants
 *
 * @param property - CSS property name
 * @param value - Computed value of the property
 * @return True when the value creates a containing block
 */
function isContainingBlockValue(property: string, value: string): boolean {
  if (value === "" || value === "normal") {
    return false;
  }

  switch (property) {
    case "will-change":
      return WILL_CHANGE_CONTAINING_BLOCK_REGEX.test(value);
    case "contain":
      return CONTAIN_CONTAINING_BLOCK_REGEX.test(value);
    case "content-visibility":
      return value === "auto" || value === "hidden";
    default:
      return value !== "none";
  }
}

/**
 * Resolve a size token (e.g. `--s-2`) to pixels
 *
 * @description
 * Size tokens are rem values — resolved against the root font size
 *
 * @param token - Size token name
 * @return Pixel value of the token
 */
function sizeTokenToPx(token: string): number {
  const rootStyles = getComputedStyle(document.documentElement);

  return (
    Number.parseFloat(rootStyles.getPropertyValue(token)) *
    Number.parseFloat(rootStyles.fontSize)
  );
}

/**
 * Warn about ancestors that break the fixed panel position (dev only)
 *
 * @description
 * An ancestor with `transform`/`filter`/`contain` and similar properties
 * becomes a containing block for fixed descendants — the panel starts
 * positioning against that ancestor instead of the viewport and may be
 * clipped again. Checked on every open, only in dev
 */
function warnOnFixedContainingBlock() {
  if (!import.meta.dev) {
    return;
  }

  let el: HTMLElement | null = rootRef.value?.parentElement ?? null;
  while (el !== null) {
    const styles = getComputedStyle(el);

    for (const property of CONTAINING_BLOCK_PROPERTIES) {
      const value = styles.getPropertyValue(property);
      if (isContainingBlockValue(property, value)) {
        console.warn(
          `[UiDropdown] ancestor <${el.tagName.toLowerCase()}> has \`${property}: ${value}\` — it becomes a containing block for the fixed panel and may break its position/clipping`,
        );
      }
    }

    el = el.parentElement;
  }
}

/**
 * Recalculate the dropdown panel width so it never overflows the viewport
 *
 * @description
 * Matches the trigger root when requested; otherwise caps the panel at
 * `var(--s-18)`. For `left` alignment the available space is measured from
 * the root left edge to the viewport right border, for `right` alignment —
 * from the viewport left border to the root right edge. Centered panels may
 * use the full viewport width. A `var(--s-2)` gap is kept at the viewport edges
 */
function updatePanelWidth() {
  const rootRect = rootRef.value?.getBoundingClientRect();

  if (!rootRect) {
    return;
  }

  const available =
    props.align === "center"
      ? document.documentElement.clientWidth - sizeTokenToPx("--s-2")
      : props.align === "right"
        ? rootRect.right
        : document.documentElement.clientWidth - rootRect.left;

  const preferredWidth = props.matchTriggerWidth
    ? `${rootRect.width}px`
    : "var(--s-18)";

  panelWidth.value = `min(${preferredWidth}, calc(${available}px - var(--s-2)))`;
}

/**
 * Resolve horizontal panel coordinates for the selected alignment.
 *
 * @description
 * Centered panels shift toward the viewport interior when their preferred
 * position would cross its edge.
 *
 * @param rootRect - Trigger root bounds
 * @param width - Rendered panel width, when available
 * @return Fixed-position horizontal coordinates
 */
function getPanelHorizontalPosition(
  rootRect: DOMRect,
  width = 0,
): Record<string, string> {
  const layoutWidth = document.documentElement.clientWidth;

  if (props.align === "right") {
    return {
      right: `${layoutWidth - rootRect.right}px`,
    };
  }

  if (props.align === "center") {
    const gap = sizeTokenToPx("--s-2");
    const centeredLeft = (rootRect.left + rootRect.right - width) / 2;
    const left = Math.max(
      gap,
      Math.min(centeredLeft, layoutWidth - gap - width),
    );

    return {
      left: `${left}px`,
    };
  }

  return {
    left: `${rootRect.left}px`,
  };
}

/**
 * Position the fixed panel against the trigger root
 *
 * @description
 * The panel is `position: fixed` — it is not clipped by ancestors'
 * `overflow` (e.g. a scrolling list the trigger lives in). The position is
 * computed once on open: horizontally by `align`, vertically on the preferred
 * `side`. Scroll and resize close the panel instead of
 * moving it
 */
function updatePanelPosition() {
  const rootRect = rootRef.value?.getBoundingClientRect();

  if (!rootRect) {
    return;
  }

  const gap = sizeTokenToPx("--s-2");

  panelStyle.value = {
    ...(props.side === "top"
      ? {
          bottom: `${window.innerHeight - rootRect.top + gap}px`,
        }
      : {
          top: `${rootRect.bottom + gap}px`,
        }),
    ...getPanelHorizontalPosition(rootRect),
  };
}

/**
 * Fit the panel into the available viewport height
 *
 * @description
 * Runs after the panel is rendered (its natural height is measurable only
 * then). The panel stays on its preferred side when it fits there, otherwise
 * it moves to the opposite side when it fits there. If neither side fits,
 * the side with more space is used and the panel height is capped to that space
 */
function fitPanelIntoViewport() {
  const rootRect = rootRef.value?.getBoundingClientRect();
  const panelRect = panelRef.value?.getBoundingClientRect();

  if (!(rootRect && panelRect)) {
    return;
  }

  const gap = sizeTokenToPx("--s-2");
  const spaceAbove = Math.max(rootRect.top - gap * 2, 0);
  const spaceBelow = Math.max(
    window.innerHeight - rootRect.bottom - gap * 2,
    0,
  );
  const placeAbove =
    props.side === "top"
      ? panelRect.height <= spaceAbove ||
        (panelRect.height > spaceBelow && spaceAbove > spaceBelow)
      : panelRect.height > spaceBelow &&
        (panelRect.height <= spaceAbove || spaceAbove > spaceBelow);
  const maxHeight = placeAbove ? spaceAbove : spaceBelow;

  panelStyle.value = {
    maxHeight: `${maxHeight}px`,
    ...getPanelHorizontalPosition(rootRect, panelRect.width),
    ...(placeAbove
      ? {
          bottom: `${window.innerHeight - rootRect.top + gap}px`,
        }
      : {
          top: `${rootRect.bottom + gap}px`,
        }),
  };
}

watch(open, async (isOpen) => {
  emit("openChange", isOpen);

  if (!isOpen) {
    const activeElement = document.activeElement;
    if (
      activeElement instanceof HTMLElement &&
      panelRef.value?.contains(activeElement)
    ) {
      rootRef.value?.querySelector<HTMLElement>("button")?.focus();
    }
    return;
  }

  // The panel is rendered only while open — measure it after render to
  // choose the side and cap its height to the available viewport space
  await nextTick();
  fitPanelIntoViewport();
});

/**
 * Toggle the dropdown panel visibility
 */
function toggle() {
  if (open.value && props.isLoading) {
    return;
  }

  if (!open.value) {
    updatePanelWidth();
    updatePanelPosition();
    warnOnFixedContainingBlock();
  }

  open.value = !open.value;
}

/**
 * Close the dropdown on Esc
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && open.value && !props.isLoading) {
    open.value = false;
  }
}
useEventListener(document, "keydown", onKeydown);

useEventListener(panelRef, "pointerdown", () => {
  isPanelPointerDown = true;
});
useEventListener(
  document,
  [
    "pointercancel",
    "pointerup",
  ],
  () => {
    isPanelPointerDown = false;
  },
  {
    capture: true,
  },
);

// Scroll events don't bubble — a capture listener on the document catches
// scrolls of any scrolling ancestor (the accordion list, the page itself).
// The panel is closed instead of being dragged along with the trigger
useEventListener(
  document,
  "scroll",
  (event) => {
    const target = event.target;
    const isPanelScroll =
      target instanceof Node && panelRef.value?.contains(target);

    if (
      open.value &&
      !props.isLoading &&
      !(isPanelScroll || isPanelPointerDown)
    ) {
      open.value = false;
    }
  },
  {
    capture: true,
    passive: true,
  },
);

// A width change makes the fixed horizontal position stale. Height-only
// resizes are ignored: mobile browsers emit them when the keyboard opens.
useEventListener("resize", () => {
  const currentWidth = document.documentElement.clientWidth;
  const widthChanged = viewportWidth !== null && currentWidth !== viewportWidth;
  viewportWidth = currentWidth;

  if (open.value && widthChanged && !props.isLoading) {
    open.value = false;
  }
});

onClickOutside(rootRef, () => {
  if (props.outsideClose && !props.isLoading) {
    open.value = false;
  }
});

defineExpose({
  toggle,
});
</script>

<style scoped>
.ui_dropdown {
  position: relative;

  display: block;

  width: fit-content;
}

.dropdown_panel {
  position: fixed;
  z-index: var(--z-header);

  display: flex;
  flex-direction: column;

  box-sizing: border-box;
  width: v-bind(panelWidth);
  min-width: var(--s-19);
  padding: var(--s-3);
  overflow: hidden;
  background-color: var(--plt-neutral-bg-default);

  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-1);
  box-shadow: var(--shadow-1);

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);

    min-height: 0;
    overflow-y: auto;
  }
}
</style>
