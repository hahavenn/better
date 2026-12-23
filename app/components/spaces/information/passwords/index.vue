<template>
  <p class="text_small">
    <strong>{{ t("method") }}</strong>
    <br>
    AES-256-GCM
  </p>
  <p
    class="text_small"
    v-if="ui.summary"
  >
    <strong>{{ t("count") }}</strong>
    <br>
    {{ ui.summary.count }} / {{ MAX_PASSWORD_ENTRIES }}
  </p>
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

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

const { t } = useI18n({
  useScope: "local",
});

const ui = usePasswordsUiStore();
</script>
