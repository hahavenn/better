<template>
  <UiButton
    data-action-log="passwords.add"
    v-if="!isMobile"
    :aria-label="$t('spaces.passwords.add')"
    :data-tutorial-target="targets.ADD"
    :disabled="
      !ui.unlocked ||
      ui.busy ||
      !ui.summary ||
      ui.summary.count >= MAX_PASSWORD_ENTRIES
    "
    :icon="{
      icon: 'add',
    }"
    @click="ui.run('add')"
  >
    {{ $t("spaces.passwords.add") }}
  </UiButton>

  <UiButton
    data-action-log="passwords.lock.toggle"
    no-background
    square
    v-if="ui.summary?.mode === 'master'"
    :aria-label="label"
    :data-tutorial-target="targets.LOCK"
    :icon="{
      icon: ui.unlocked ? 'lock_open' : 'lock',
    }"
    :is-active="!ui.unlocked"
    :title="label"
    @click="ui.run('lock')"
  />
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import targets from "~/constants/spaces/tutorialTargets/passwords.js";
import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import useBreakpoints from "~/composables/useBreakpoints.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const { t } = useI18n({
  useScope: "local",
});

const { t: globalT } = useI18n({
  useScope: "global",
});

const ui = usePasswordsUiStore();
const { isMobile } = useBreakpoints();
const label = computed(() =>
  ui.unlocked ? t("lock") : globalT("spaces.passwords.unlock"),
);
</script>
