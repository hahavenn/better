<template>
  <div
    class="progressbar"  
    role="progressbar"
    :aria-valuemin="0"
    :aria-valuemax="100"
    :aria-valuenow="(progressValue * 100).toFixed(2)"
    :aria-labelledby="props.ariaLabelledBy"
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
        v-for="i in total - 1"
        class="cell"
        :style="{
          left: `calc(${(i / total) * 100}% - var(--s-3))`,
        }"
        aria-hidden="true"
      >
        <div
          v-if="i !== total"
          class="separator"
        ></div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
  total: number;
  completed: number;
  ariaLabelledBy?: string;
}>();

const progressValue = computed(() =>
  props.total !== 0 ? props.completed / props.total : 0
);
</script>

<style scoped>
.progressbar {
  position: relative;

  height: var(--s-7);
  width: 100%;

  overflow: hidden;

  border-radius: var(--s-3);
  border: var(--s-1) solid var(--plt-neutral-border-dark-default);
  @media (prefers-color-scheme: dark) {
    border-color: var(--plt-neutral-border-light-default);
  }
}

.progress {
  position: absolute;
  height: 100%;
  /* @todo success color */
  background-color: #00c951;
}

.cell {
  position: absolute;
  
  display: flex;

  height: 100%;

  padding-inline: var(--s-3);
}
.separator {
  height: 100%;
  width: var(--s-1);
  background-color: var(--plt-neutral-border-dark-default);
  @media (prefers-color-scheme: dark) {
    background-color: var(--plt-neutral-border-light-default);
  }
}
</style>
