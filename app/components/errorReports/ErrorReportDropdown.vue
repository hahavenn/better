<template>
  <UiDropdown
    align="right"
    ref="dropdownRef"
  >
    <template #trigger="{ open, panelId, toggle }">
      <UiButton
        aria-haspopup="true"
        data-action-log="errorReport.open"
        :aria-controls="panelId"
        :aria-expanded="open"
        :icon="{ icon: 'bug_report' }"
        @click="toggle"
      >
        {{ isMobile ? "" : $t("errorReport.open") }}
      </UiButton>
    </template>

    <form
      class="error_report_form"
      @submit.prevent="submit"
    >
      <UiTextArea
        dynamic
        label-visible
        v-model="description"
        :disabled="isSubmitting"
        :label="$t('errorReport.description')"
        :max-length="MAX_ERROR_REPORT_DESCRIPTION_LENGTH"
        :placeholder="$t('errorReport.description_placeholder')"
      />

      <UiButton
        data-action-log="errorReport.submit"
        type="submit"
        :disabled="description.trim().length === 0"
        :is-loading="isSubmitting"
      >
        {{ $t("errorReport.submit") }}
      </UiButton>
    </form>
  </UiDropdown>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef, useI18n, useRoute, useTemplateRef } from "#imports";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import {
  ERROR_REPORTS_ENDPOINT,
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
} from "~~/shared/constants/errorReports.js";

import sanitizeRoute from "~/utils/actionLogger/sanitizeRoute.ts";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";

import useBreakpoints from "~/composables/useBreakpoints.ts";
import useSafeFetch from "~/composables/useSafeFetch.ts";
import useToast from "~/composables/useToast.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const actionLoggerStore = useActionLoggerStore();
const request = useSafeFetch();
const route = useRoute();
const { t } = useI18n();
const toast = useToast();
const { isMobile } = useBreakpoints();

const description = shallowRef("");
const isSubmitting = shallowRef(false);
const dropdownRef = useTemplateRef<{
  toggle: () => void;
}>("dropdownRef");

async function submit() {
  const normalizedDescription = description.value.trim();
  if (isSubmitting.value || normalizedDescription.length === 0) {
    return;
  }

  isSubmitting.value = true;
  const result = await request<ErrorReportsCreateResponse>(
    ERROR_REPORTS_ENDPOINT,
    {
      body: {
        actions: [
          ...actionLoggerStore.actions,
        ],
        description: normalizedDescription,
        route: sanitizeRoute(route.path),
        screen: {
          devicePixelRatio: window.devicePixelRatio,
          height: window.screen.height,
          width: window.screen.width,
        },
      },
      method: "POST",
    },
  );
  isSubmitting.value = false;

  if (!result.ok) {
    return;
  }

  description.value = "";
  dropdownRef.value?.toggle();
  toast.show({
    description: t("errorReport.success"),
    type: "success",
  });
}
</script>

<style scoped>
.error_report_form {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
  width: calc(var(--s-18) - 2 * (var(--s-3) + var(--s-1)));
  max-width: 100%;
}
</style>
