<template>
  <UiSelect
    style="padding: var(--s-2) var(--s-4);"
    v-if="isMobile"
    :label="$t('workspaces.actions._')"
    :listbox-align="'right'"
    :options="Object.values(ACTION_OPTIONS)"
    :placeholder="$t('workspaces.actions._')"
    :without-v-model="true"
    @selected="onSelect"
  />
  <div
    class="actions_list"
    v-else
  >
    <UiButton
      style="width: auto;"
      v-for="a in Object.values(ACTION_OPTIONS)"
      :key="a.id"
      :aria="{ label: a.name }"
      :aria-expanded="false"
      :no-border="true"
      @click="onSelect(a)"
    >
      {{ a.name }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.ts";

import useBreakpoints from "~/composables/useBreakpoints.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";

const { isMobile } = useBreakpoints();
const { t } = useI18n();

const emit = defineEmits<{
  create: [];
}>();

const ACTION_OPTIONS = {
  create: {
    id: "create",
    name: t("action.create"),
  },
  edit: {
    id: "edit",
    name: t("action.edit"),
  },
  delete: {
    id: "delete",
    name: t("action.delete"),
  },
} as const;

function onSelect(option: UiSelectOption) {
  switch (option.id) {
    case ACTION_OPTIONS.create.id: {
      emit("create");
      break;
    }
    case ACTION_OPTIONS.edit.id: {
      break;
    }
    case ACTION_OPTIONS.delete.id: {
      break;
    }
    default: {
      break;
    }
  }
}
</script>

<style scoped>
.actions_list {
  width: auto;

  padding: var(--s-2) var(--s-4);

  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--s-4);
}
</style>
