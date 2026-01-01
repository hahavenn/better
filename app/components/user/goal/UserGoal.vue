<template>
  <article
    class="flex flex-col gap-4"
  >
    <h1
      :id="props.goal.id.toString()"
      class="font-bold"
    >
      {{ `Goal: ${props.goal.name} (${completePercent}%)` }}
    </h1>
    <p>
      {{ props.goal.description }}
    </p>

    <ProgressBar
      :ariaLabelledBy="props.goal.id.toString()"
      :total
      :completed
    />

    <ul
      :aria-label="'Steps to complete your goal'"
      :aria-labelledby="props.goal.id.toString()"
      class="grid-rows-masonry grid w-full grid-flow-row-dense grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-4"
    >
      <UserGoalStep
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

import UserGoalStep from "./components/Step.vue";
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

<style scoped></style>
