<template>
  <article>
    <h1 :id="props.goal.id.toString()">
      {{ `Goal: ${props.goal.name} (${completePercent}%)` }}
    </h1>
    <p class="text_default">
      {{ props.goal.description }}
    </p>

    <ProgressBar
      :ariaLabelledBy="props.goal.id.toString()"
      :total
      :completed
    />

    <h2>
      Your milestones:
    </h2>
    <ul
      class="steps"
      :aria-label="'Steps to complete your goal'"
      :aria-labelledby="props.goal.id.toString()"
    >
      <Step
        v-for="step in props.goal.steps"
        :key="step.id"
        :step
      />
    </ul>
  </article>
</template>

<script lang="ts" setup>
import useGoalsStore from "~/stores/goals";

import { goalIdKey } from "./provideInject";
import type { UserGoal } from "~~/shared/types/goal";

import Step from "./components/Step.vue";
import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";

const props = defineProps<{
  goal: UserGoal;
}>();
provide(goalIdKey, props.goal.id);

const goalsStore = useGoalsStore();

const completed = computed(() =>
  goalsStore.calcCompletedParts(props.goal)
);
const total = computed(() =>
  goalsStore.calcTotalParts(props.goal)
);
const completePercent = computed(() =>
  ((completed.value / total.value) * 100).toFixed(2)
);
</script>

<style scoped>
article {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);
}

.steps {
  width: 100%;

  display: grid;
  grid-auto-flow: row dense;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: var(--s-8);

  @media (width >= 48rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (width >= 80rem) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
