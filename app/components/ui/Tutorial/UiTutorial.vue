<template>
  <Teleport to="body">
    <div
      class="ui_tutorial"
      v-if="model && currentStep"
    >
      <div
        aria-hidden="true"
        class="target_outline"
        v-if="targetRef"
        :class="`loading_gradient-${outlineGradientType}`"
        :style="outlineStyle"
      />

      <section
        class="tooltip"
        role="dialog"
        tabindex="-1"
        v-if="targetRef"
        ref="tooltipRef"
        :aria-describedby="descriptionId"
        :aria-labelledby="titleId"
        :data-placement="tooltipPlacement"
        :style="tooltipStyle"
      >
        <p class="step_counter">
          {{ stepCounter }}
        </p>
        <h2 :id="titleId">{{ currentStep.title }}</h2>
        <p :id="descriptionId">{{ currentStep.description }}</p>

        <div class="actions">
          <UiButton
            :no-border="true"
            @click="close"
          >
            {{ t("actions.close") }}
          </UiButton>

          <UiButton
            square
            :aria-label="
              currentStepIndex === props.steps.length - 1
                ? t('actions.finish')
                : t('actions.next')
            "
            :icon="{
              icon: 'arrow_back',
              rotateTurn: 0.5,
            }"
            :no-border="true"
            @click="next"
            @pointerdown.prevent
          />
        </div>
      </section>

      <p
        aria-live="polite"
        class="a11y_visible"
        v-if="targetRef"
      >
        {{ announcement }}
      </p>
    </div>
  </Teleport>
</template>

<i18n
  lang="json"
  src="./UiTutorial.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import type { CSSProperties } from "vue";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useEventListener,
  useI18n,
  useId,
  useResizeObserver,
  useTemplateRef,
  watch,
} from "#imports";

import type {
  UiTutorialError,
  UiTutorialPlacement,
  UiTutorialProps,
  UiTutorialStep,
} from "./types.js";

import useLoadingGradient from "~/composables/useLoadingGradient.ts";

import __getPlacement from "./__getPlacement.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const TARGET_ATTRIBUTE = "data-tutorial-target";
const ACTIVE_TARGET_ATTRIBUTE = "data-tutorial-active";
const OPTIONAL_TARGET_TIMEOUT = 350;
const POSITION_GAP = 12;
const OUTLINE_GAP = 4;

const props = withDefaults(defineProps<UiTutorialProps>(), {
  targetTimeout: 2500,
});

const emit = defineEmits<{
  close: [];
  complete: [];
  error: [
    error: UiTutorialError,
  ];
}>();

const model = defineModel<boolean>({
  required: true,
});

const { t } = useI18n({
  useScope: "local",
});
const tooltipRef = useTemplateRef<HTMLElement>("tooltipRef");
const targetRef = shallowRef<HTMLElement | null>(null);
const outlineGradientType = useLoadingGradient(() => targetRef.value !== null);
const currentStepIndex = shallowRef(0);
const tooltipPlacement = shallowRef<UiTutorialPlacement>("bottom");
const tooltipStyle = shallowRef<CSSProperties>({
  visibility: "hidden",
});
const outlineStyle = shallowRef<CSSProperties>({});

const id = useId();
const titleId = `${id}-title`;
const descriptionId = `${id}-description`;

const currentStep = computed(() => props.steps[currentStepIndex.value] ?? null);
const stepCounter = computed(() =>
  t("step", {
    current: currentStepIndex.value + 1,
    total: props.steps.length,
  }),
);
const announcement = computed(() =>
  currentStep.value
    ? `${stepCounter.value}. ${currentStep.value.title}. ${currentStep.value.description}`
    : "",
);

let previouslyFocused: HTMLElement | null = null;
let advanceTimer: ReturnType<typeof setTimeout> | null = null;
let isAdvancing = false;
let isNextTargetActivation = false;
let expandedTutorialTarget: HTMLElement | null = null;
let resolutionVersion = 0;
let positionFrame: number | null = null;
let positionSignature: string | null = null;
let tutorialScrollFrame: number | null = null;
let isTutorialScroll = false;

function __isVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  return (
    element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0
  );
}

function __findTarget(target: string): HTMLElement | null {
  return (
    [
      ...document.querySelectorAll<HTMLElement>(`[${TARGET_ATTRIBUTE}]`),
    ].find(
      (element) =>
        element.dataset["tutorialTarget"] === target && __isVisible(element),
    ) ?? null
  );
}

function __getControlledPanel(target: HTMLElement): HTMLElement | null {
  const panelId = target.getAttribute("aria-controls");
  return panelId ? document.getElementById(panelId) : null;
}

function __containsEventTarget(
  container: HTMLElement | null,
  eventTarget: EventTarget | null,
): boolean {
  return Boolean(
    eventTarget instanceof Node && container?.contains(eventTarget),
  );
}

function __getExpandedTutorialTarget(): HTMLElement | null {
  if (
    expandedTutorialTarget &&
    document.contains(expandedTutorialTarget) &&
    expandedTutorialTarget.getAttribute("aria-expanded") === "true"
  ) {
    return expandedTutorialTarget;
  }

  expandedTutorialTarget = null;
  return null;
}

async function __waitForTarget(
  target: string,
  timeout: number,
): Promise<HTMLElement | null> {
  const startedAt = performance.now();

  return await new Promise((resolve) => {
    const poll = () => {
      const element = __findTarget(target);
      if (element) {
        resolve(element);
        return;
      }

      if (performance.now() - startedAt > timeout) {
        resolve(null);
        return;
      }

      setTimeout(poll, 50);
    };

    poll();
  });
}

function __isOutsideViewport(rect: DOMRect): boolean {
  return (
    rect.top < POSITION_GAP ||
    rect.left < POSITION_GAP ||
    rect.bottom > window.innerHeight - POSITION_GAP ||
    rect.right > document.documentElement.clientWidth - POSITION_GAP
  );
}

function __expandBorderRadius(radius: string): string {
  return radius
    .split(" ")
    .map((value) => `calc(${value} + ${OUTLINE_GAP}px)`)
    .join(" ");
}

function __updatePosition() {
  if (positionFrame !== null) {
    return;
  }

  positionFrame = requestAnimationFrame(() => {
    positionFrame = null;

    const target = targetRef.value;
    const tooltip = tooltipRef.value;
    const step = currentStep.value;
    if (target && !document.contains(target)) {
      targetRef.value = null;
      return;
    }
    if (!(target && tooltip && step)) {
      return;
    }

    const targetRect = target.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const targetStyle = getComputedStyle(target);
    const viewport = {
      height: window.innerHeight,
      width: document.documentElement.clientWidth,
    };
    const signature = [
      targetRect.left,
      targetRect.top,
      targetRect.width,
      targetRect.height,
      tooltipRect.width,
      tooltipRect.height,
      viewport.width,
      viewport.height,
      step.placement,
      targetStyle.borderBottomLeftRadius,
      targetStyle.borderBottomRightRadius,
      targetStyle.borderTopLeftRadius,
      targetStyle.borderTopRightRadius,
    ].join(":");

    if (signature !== positionSignature) {
      positionSignature = signature;
      const placement = __getPlacement(
        targetRect,
        tooltipRect,
        viewport,
        step.placement ?? "bottom",
        POSITION_GAP,
      );

      tooltipPlacement.value = placement.placement;
      tooltipStyle.value = {
        left: `${placement.left}px`,
        top: `${placement.top}px`,
      };
      outlineStyle.value = {
        borderBottomLeftRadius: __expandBorderRadius(
          targetStyle.borderBottomLeftRadius,
        ),
        borderBottomRightRadius: __expandBorderRadius(
          targetStyle.borderBottomRightRadius,
        ),
        borderTopLeftRadius: __expandBorderRadius(
          targetStyle.borderTopLeftRadius,
        ),
        borderTopRightRadius: __expandBorderRadius(
          targetStyle.borderTopRightRadius,
        ),
        height: `${targetRect.height + OUTLINE_GAP * 2}px`,
        left: `${targetRect.left - OUTLINE_GAP}px`,
        top: `${targetRect.top - OUTLINE_GAP}px`,
        width: `${targetRect.width + OUTLINE_GAP * 2}px`,
      };
    }

    if (model.value && targetRef.value === target) {
      __updatePosition();
    }
  });
}

async function __showStep(index: number, focusTooltip = false) {
  const version = ++resolutionVersion;
  const step = props.steps[index];
  if (!(model.value && step)) {
    return;
  }

  targetRef.value = null;
  positionSignature = null;
  outlineStyle.value = {
    visibility: "hidden",
  };
  tooltipStyle.value = {
    visibility: "hidden",
  };

  const target = await __waitForTarget(
    step.target,
    step.optional ? OPTIONAL_TARGET_TIMEOUT : props.targetTimeout,
  );
  if (version !== resolutionVersion || !model.value) {
    return;
  }

  if (!target) {
    if (step.optional && index < props.steps.length - 1) {
      await __showStep(index + 1, focusTooltip);
      return;
    }

    if (step.optional) {
      complete();
      return;
    }

    model.value = false;
    emit("error", {
      stepId: step.id,
      target: step.target,
    });
    return;
  }

  currentStepIndex.value = index;
  targetRef.value = target;

  const targetRect = target.getBoundingClientRect();
  if (__isOutsideViewport(targetRect)) {
    isTutorialScroll = true;
    target.scrollIntoView({
      behavior: "instant",
      block: "center",
      inline: "nearest",
    });
    if (tutorialScrollFrame !== null) {
      cancelAnimationFrame(tutorialScrollFrame);
    }
    tutorialScrollFrame = requestAnimationFrame(() => {
      tutorialScrollFrame = null;
      isTutorialScroll = false;
    });
  }

  await nextTick();
  __updatePosition();

  if (focusTooltip) {
    await nextTick();
    tooltipRef.value?.focus({
      preventScroll: true,
    });
  }
}

function complete() {
  model.value = false;
  emit("complete");
}

async function __advance(stepId: UiTutorialStep["id"]) {
  if (isAdvancing || currentStep.value?.id !== stepId) {
    return;
  }

  isAdvancing = true;
  try {
    await __showStep(currentStepIndex.value + 1);
  } finally {
    isAdvancing = false;
  }
}

function __queueAdvance() {
  const stepId = currentStep.value?.id;
  if (advanceTimer !== null || isAdvancing || !stepId) {
    return;
  }

  advanceTimer = setTimeout(() => {
    advanceTimer = null;
    __advance(stepId);
  }, 0);
}

function __clickTarget(target: HTMLElement) {
  if (target instanceof HTMLFormElement) {
    const submitter = target.querySelector<HTMLElement>(
      'button[type="submit"], input[type="submit"]',
    );
    if (submitter) {
      submitter.click();
      return;
    }

    target.requestSubmit();
    return;
  }

  target.click();
}

function next() {
  if (currentStepIndex.value >= props.steps.length - 1) {
    complete();
    return;
  }

  const target = targetRef.value;
  const nextAction = currentStep.value?.nextAction ?? "activate";
  const canActivateTarget = Boolean(
    target && document.contains(target) && __isVisible(target),
  );
  const shouldClickTarget =
    canActivateTarget &&
    (nextAction === "activate" ||
      nextAction === "activate-and-wait" ||
      (nextAction === "close" &&
        target?.getAttribute("aria-expanded") === "true"));
  if (target && shouldClickTarget) {
    isNextTargetActivation = true;
    try {
      __clickTarget(target);
    } finally {
      isNextTargetActivation = false;
    }
  }

  if (nextAction !== "activate-and-wait" || !canActivateTarget) {
    __queueAdvance();
  }
}

function close() {
  model.value = false;
  emit("close");
}

async function onDocumentClick(event: MouseEvent) {
  const target = targetRef.value;
  if (
    isNextTargetActivation ||
    !target ||
    !__containsEventTarget(target, event.target)
  ) {
    return;
  }

  const step = currentStep.value;
  if (!step) {
    return;
  }

  await nextTick();

  if (currentStep.value?.id !== step.id) {
    return;
  }

  if (target.hasAttribute("aria-expanded")) {
    expandedTutorialTarget =
      target.getAttribute("aria-expanded") === "true" ? target : null;
  }

  if (step.advanceOnTargetClick) {
    __queueAdvance();
  }
}

async function onTargetFocusout(event: FocusEvent) {
  const step = currentStep.value;
  const target = targetRef.value;
  if (
    isNextTargetActivation ||
    !step?.closeOnTargetBlur ||
    event.currentTarget !== target ||
    !target ||
    __containsEventTarget(tooltipRef.value, event.relatedTarget)
  ) {
    return;
  }

  await nextTick();
  if (
    currentStep.value?.id !== step.id ||
    (document.contains(target) && __isVisible(target))
  ) {
    return;
  }

  close();
}

function onDocumentPointerdown(event: PointerEvent) {
  if (!model.value) {
    return;
  }

  const target = targetRef.value;
  if (
    __containsEventTarget(tooltipRef.value, event.target) ||
    __containsEventTarget(target, event.target)
  ) {
    return;
  }

  const expandedTarget = __getExpandedTutorialTarget();
  if (
    expandedTarget &&
    !__containsEventTarget(__getControlledPanel(expandedTarget), event.target)
  ) {
    close();
  }
}

function onDocumentScroll(event: Event) {
  const expandedTarget = __getExpandedTutorialTarget();
  if (
    model.value &&
    expandedTarget &&
    !isTutorialScroll &&
    !__containsEventTarget(__getControlledPanel(expandedTarget), event.target)
  ) {
    close();
    return;
  }

  __updatePosition();
}

function advanceFrom(stepId: UiTutorialStep["id"]) {
  if (!(model.value && currentStep.value?.id === stepId)) {
    return;
  }

  __queueAdvance();
}

function onKeydown(event: KeyboardEvent) {
  if (model.value && event.key === "Escape") {
    event.preventDefault();
    close();
  }
}

useEventListener(document, "keydown", onKeydown);
useEventListener(document, "click", onDocumentClick);
useEventListener(document, "pointerdown", onDocumentPointerdown, {
  capture: true,
});
useEventListener(document, "scroll", onDocumentScroll, {
  capture: true,
});
useEventListener(globalThis, "resize", __updatePosition);
useEventListener(targetRef, "focusout", onTargetFocusout);
useResizeObserver(targetRef, __updatePosition);
useResizeObserver(tooltipRef, __updatePosition);

watch(
  targetRef,
  (target, previousTarget) => {
    previousTarget?.removeAttribute(ACTIVE_TARGET_ATTRIBUTE);
    target?.setAttribute(ACTIVE_TARGET_ATTRIBUTE, "true");
  },
  {
    flush: "sync",
  },
);

watch(
  model,
  async (open) => {
    if (open) {
      previouslyFocused =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      currentStepIndex.value = 0;
      await __showStep(0, true);
      return;
    }

    resolutionVersion += 1;
    targetRef.value = null;
    expandedTutorialTarget = null;
    positionSignature = null;
    if (advanceTimer !== null) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus({
        preventScroll: true,
      });
    }
    previouslyFocused = null;
  },
  {
    immediate: true,
  },
);

watch(
  () => props.steps,
  () => {
    if (model.value) {
      __showStep(Math.min(currentStepIndex.value, props.steps.length - 1));
    }
  },
);

onBeforeUnmount(() => {
  resolutionVersion += 1;
  targetRef.value?.removeAttribute(ACTIVE_TARGET_ATTRIBUTE);
  if (advanceTimer !== null) {
    clearTimeout(advanceTimer);
  }
  if (positionFrame !== null) {
    cancelAnimationFrame(positionFrame);
  }
  if (tutorialScrollFrame !== null) {
    cancelAnimationFrame(tutorialScrollFrame);
  }
});

defineExpose({
  advanceFrom,
});
</script>

<style scoped>
.ui_tutorial {
  position: fixed;
  inset: 0;
  z-index: var(--z-dialog);

  pointer-events: none;

  .target_outline {
    position: fixed;

    box-sizing: border-box;
    padding: var(--s-2);

    background: conic-gradient(
      from var(--loader-angle),
      var(--loader-color-1),
      var(--loader-color-2),
      var(--loader-color-1)
    );

    -webkit-mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    mask-composite: exclude;

    animation: tutorial_outline_spin 1.5s linear infinite;
    transition: none;
  }

  .tooltip {
    position: fixed;

    display: flex;
    flex-direction: column;
    gap: var(--s-5);

    width: min(22rem, calc(100dvw - var(--s-12)));
    max-height: calc(100dvh - var(--s-12));
    overflow-y: auto;
    padding: var(--s-8);

    pointer-events: auto;
    background-color: var(--plt-neutral-bg-default);
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-3);
    box-shadow: var(--shadow-1);
    outline: none;
    transition: none;

    .step_counter {
      font-size: var(--s-20);
      color: var(--plt-neutral-text-disabled);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--s-5);
      align-items: center;
      justify-content: space-between;
      margin-top: var(--s-3);
    }

    :deep(.ui_button) {
      width: auto;

      &:not(:disabled) {
        background-color: var(--ui-container-bg);

        &:active {
          background-color: var(--ui-button-bg-active);
        }

        @media (hover: hover) {
          &:hover {
            background-color: var(--ui-button-bg-hover);
          }
        }
      }
    }
  }
}

@keyframes tutorial_outline_spin {
  to {
    --loader-angle: 360deg;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui_tutorial .target_outline {
    animation: none;
  }
}
</style>
