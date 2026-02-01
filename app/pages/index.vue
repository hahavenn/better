<template>
  <ClientOnly v-if="goalsStore.goals.length > 0">
    <UiContainer>
      <UserGoal
        v-for="goal in goalsStore.goals"
        :key="goal.id"
        :goal
      />
    </UiContainer>

    <template #fallback></template>
  </ClientOnly>
</template>

<script lang="ts" setup>
import useGoalsStore from "~/stores/goals";

import UserGoal from "~/components/user/goal/UserGoal.vue";

const goalsStore = useGoalsStore();
</script>

<style scoped></style>
