<template>
  <strong class="dropdown_heading">{{ t("actions") }}</strong>

  <UiButton
    content-align="left"
    data-action-log="passwords.selection.start"
    no-background
    no-border
    size="--s-13"
    v-if="isMobile"
    :disabled="
      !ui.menu?.canSelectAll || ui.menu.isSelecting || context.isBlocked
    "
    :icon="{
      icon: 'check_circle',
    }"
    @click="
      ui.run('select');
      emit('close');
    "
  >
    {{ t("select") }}
  </UiButton>

  <UiButton
    content-align="left"
    no-background
    no-border
    size="--s-13"
    :data-action-log="
      ui.menu?.areAllSelected
        ? 'passwords.selection.clearAll'
        : 'passwords.selection.selectAll'
    "
    :disabled="!ui.menu?.canSelectAll || context.isBlocked"
    :icon="{
      icon: ui.menu?.areAllSelected ? 'close' : 'check_circle',
    }"
    @click="
      ui.run('toggleAll');
      emit('close');
    "
  >
    {{
      ui.menu?.areAllSelected
        ? $t("action.clear_selection")
        : $t("action.select_all")
    }}
  </UiButton>

  <UiButton
    content-align="left"
    no-background
    no-border
    size="--s-13"
    v-for="item in actions"
    :key="item.name"
    :data-action-log="`passwords.${item.name}.open`"
    :disabled="ui.busy || !ui.unlocked"
    :icon="{
      icon: item.icon,
    }"
    @click="
      ui.run(item.name);
      emit('close');
    "
  >
    {{
      item.name === "protection"
        ? t("protection")
        : $t(`spaces.passwords.${item.name}`)
    }}
  </UiButton>

  <UiButton
    content-align="left"
    data-action-log="passwords.deleteAll.request"
    no-background
    no-border
    palette="red"
    size="--s-13"
    :disabled="!ui.menu?.canDeleteAll"
    :icon="{
      icon: 'delete_sweep',
      fixedState: true,
      palette: 'red',
      state: 'active',
    }"
    :use-thematic-palette="false"
    @click="
      ui.run('deleteAll');
      emit('close');
    "
  >
    {{ t("delete_all") }}
  </UiButton>
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import useContextModeStore from "~/stores/contextMode.js";
import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import useBreakpoints from "~/composables/useBreakpoints.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const emit = defineEmits<{
  close: [];
}>();

const { t } = useI18n({
  useScope: "local",
});

const { isMobile } = useBreakpoints();
const context = useContextModeStore();
const ui = usePasswordsUiStore();
const actions = [
  {
    name: "protection",
    icon: "key",
  },
  {
    name: "import",
    icon: "upload_file",
  },
  {
    name: "export",
    icon: "download",
  },
] as const;
</script>

<style scoped>
.dropdown_heading {
  padding: var(--s-3);
}
</style>
