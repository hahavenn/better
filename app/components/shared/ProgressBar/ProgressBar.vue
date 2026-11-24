<template>
  <div class="progressbar_shell">
    <div
      class="progressbar"
      role="progressbar"
      :aria-label="props.aria?.label"
      :aria-labelledby="props.aria?.labelledBy"
      :aria-valuemax="100"
      :aria-valuemin="0"
      :aria-valuenow="(progressValue * 100).toFixed(2)"
      :aria-valuetext="props.aria?.valueText"
      :class="
        props.gradient === undefined
          ? undefined
          : `loading_gradient-${props.gradient}`
      "
    >
      <div
        aria-hidden="true"
        class="progress"
        :class="{
          animated: props.animated && !reducedMotion,
          gradient: props.gradient !== undefined,
        }"
        :style="{
          width: `${progressValue * 100}%`,
        }"
      ></div>

      <template v-if="props.segmented && normalizedTotal !== 0">
        <div
          aria-hidden="true"
          class="cell"
          v-for="i in normalizedTotal - 1"
          :key="i"
          :style="{
            left: `calc(${(i / normalizedTotal) * 100}% - var(--s-3))`,
          }"
        >
          <div class="separator"></div>
        </div>
      </template>
    </div>

    <div
      aria-hidden="true"
      class="confetti"
      v-if="isConfettiVisible"
      :key="confettiBurstId"
    >
      <i
        class="confetti_particle"
        v-for="particle in confettiParticles"
        :key="particle.id"
        :class="`confetti_particle-${particle.density}`"
        :style="particle.style"
      ></i>
    </div>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, useTimeoutFn, watch } from "#imports";

import type { ProgressBarProps } from "./types.js";

import useReducedMotion from "~/composables/useReducedMotion.ts";

import createConfettiParticles from "./__createConfettiParticles.js";

const CONFETTI_DURATION = 1400;

const props = withDefaults(defineProps<ProgressBarProps>(), {
  animated: false,
  confetti: false,
  segmented: true,
});

const reducedMotion = useReducedMotion();

const areValuesValid = computed(
  () =>
    Number.isInteger(props.total) &&
    props.total >= 0 &&
    Number.isInteger(props.completed) &&
    props.completed >= 0 &&
    props.completed <= props.total,
);

const normalizedTotal = computed(() =>
  Number.isInteger(props.total) && props.total > 0 ? props.total : 0,
);

const normalizedCompleted = computed(() =>
  Number.isFinite(props.completed)
    ? Math.min(Math.max(props.completed, 0), normalizedTotal.value)
    : 0,
);

const progressValue = computed(() =>
  normalizedTotal.value === 0
    ? 0
    : normalizedCompleted.value / normalizedTotal.value,
);

const isComplete = computed(
  () =>
    areValuesValid.value && props.total > 0 && props.completed === props.total,
);

const isConfettiVisible = shallowRef(false);
const confettiBurstId = shallowRef(0);
const confettiParticles = shallowRef<
  ReturnType<typeof createConfettiParticles>
>([]);

const { start: startConfettiCleanup, stop: stopConfettiCleanup } = useTimeoutFn(
  () => {
    isConfettiVisible.value = false;
    confettiParticles.value = [];
  },
  CONFETTI_DURATION,
  {
    immediate: false,
  },
);

watch(
  [
    () => props.total,
    () => props.completed,
  ],
  () => {
    if (areValuesValid.value) {
      return;
    }

    console.error(
      "[ProgressBar] Invalid progress values. Expected finite non-negative integers with completed less than or equal to total.",
      {
        completed: props.completed,
        total: props.total,
      },
    );
  },
  {
    immediate: true,
  },
);

watch(isComplete, (complete, wasComplete) => {
  if (
    !complete ||
    wasComplete !== false ||
    !props.confetti ||
    reducedMotion.value
  ) {
    return;
  }

  stopConfettiCleanup();
  confettiBurstId.value += 1;
  confettiParticles.value = createConfettiParticles();
  isConfettiVisible.value = true;
  startConfettiCleanup();
});
</script>

<style scoped>
.progressbar_shell {
  position: relative;
  z-index: var(--z-sticky);
  isolation: isolate;
  width: 100%;
}

.progressbar {
  position: relative;
  width: 100%;

  height: var(--s-7);

  overflow: hidden;
  border: var(--s-1) solid var(--plt-neutral-border-default);

  border-radius: var(--s-3);

  .progress {
    position: absolute;
    height: 100%;
    background-color: var(--plt-forest-bg-default);

    &.gradient {
      background-image: linear-gradient(
        to right,
        var(--loader-color-1),
        var(--loader-color-2),
        var(--loader-color-1)
      );
      background-size: 200% 100%;
      animation: progress_gradient 2s linear infinite paused;

      &.animated {
        animation-play-state: running;
      }

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    }
  }

  .cell {
    position: absolute;

    display: flex;

    height: 100%;

    padding-inline: var(--s-3);

    .separator {
      width: var(--s-1);
      height: 100%;
      background-color: var(--plt-neutral-border-default);
    }
  }
}

.confetti {
  position: absolute;
  z-index: var(--z-sticky);
  inset: 0;
  overflow: visible;
  pointer-events: none;

  .confetti_particle {
    position: absolute;
    top: 50%;
    left: var(--confetti-origin-x);
    width: var(--confetti-size);
    height: calc(var(--confetti-size) / 2);
    background-color: var(--plt-amber-border-default);
    border-radius: var(--s-1);
    opacity: 0;
    animation: confetti_burst 0.9s cubic-bezier(0.12, 0.72, 0.28, 1)
      var(--confetti-delay) forwards;

    &:nth-child(5n + 2) {
      background-color: var(--plt-magenta-border-default);
    }

    &:nth-child(5n + 3) {
      background-color: var(--plt-cyan-border-default);
    }

    &:nth-child(5n + 4) {
      background-color: var(--plt-forest-border-default);
    }

    &:nth-child(5n + 5) {
      background-color: var(--plt-violet-border-default);
    }

    &:nth-child(3n) {
      height: var(--confetti-size);
      border-radius: 50%;
    }
  }

  .confetti_particle-tablet {
    display: none;
  }

  @media (width >= 48rem) {
    .confetti_particle-tablet {
      display: block;
    }
  }
}

@keyframes progress_gradient {
  from {
    background-position: 0% 50%;
  }

  to {
    background-position: -200% 50%;
  }
}

@keyframes confetti_burst {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5) rotate(0deg);
  }

  12% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(
        calc(-50% + var(--confetti-x)),
        calc(-50% + var(--confetti-y))
      )
      scale(0.85) rotate(var(--confetti-rotate));
  }
}

@media (prefers-reduced-motion: reduce) {
  .confetti_particle {
    animation: none;
  }
}
</style>
