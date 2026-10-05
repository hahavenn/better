<template>
  <div
    class="progressbar"
    role="progressbar"
    :aria-labelledby="props.aria?.labelledBy"
    :aria-valuemax="100"
    :aria-valuemin="0"
    :aria-valuenow="(progressValue * 100).toFixed(2)"
    :aria-valuetext="props.aria?.valueText"
  >
    <div
      aria-hidden="true"
      class="progress"
      :style="{
        width: `${progressValue * 100}%`,
      }"
    ></div>

    <template v-if="total !== 0">
      <div
        aria-hidden="true"
        class="cell"
        v-for="i in total - 1"
        :key="i"
        :style="{
          left: `calc(${(i / total) * 100}% - var(--s-3))`,
        }"
      >
        <div
          class="separator"
          v-if="i !== total"
        ></div>
      </div>
    </template>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed } from "vue";

const props = defineProps<{
  total: number;
  completed: number;
  aria?: {
    labelledBy?: string;
    valueText?: string;
  };
}>();

const progressValue = computed(() =>
  props.total === 0 ? 0 : props.completed / props.total,
);
</script>

<style scoped>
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
    background-color: var(--status-success);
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
</style>
