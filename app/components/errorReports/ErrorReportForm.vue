<template>
  <form
    class="error_report_form"
    @submit.prevent="submit"
  >
    <UiTextArea
      class="report_description"
      label-visible
      v-model="description"
      :disabled="isSubmitting"
      :label="t('description')"
      :max-length="MAX_ERROR_REPORT_DESCRIPTION_LENGTH"
      :placeholder="t('description_placeholder')"
      :rows="5"
    />

    <UiButton
      class="report_submit"
      data-action-log="errorReport.submit"
      type="submit"
      :disabled="description.trim().length === 0"
      :is-loading="isSubmitting"
    >
      {{ t("submit") }}
    </UiButton>
  </form>
</template>

<i18n
  lang="json"
  src="./ErrorReportForm.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { shallowRef, useI18n, useRoute } from "#imports";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import {
  ERROR_REPORTS_ENDPOINT,
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
} from "~~/shared/constants/errorReports.js";

import sanitizeRoute from "~/utils/actionLogger/sanitizeRoute.ts";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";

import useSafeFetch from "~/composables/useSafeFetch.ts";
import useToast from "~/composables/useToast.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const emit = defineEmits<{
  success: [];
}>();
const description = defineModel<string>({
  default: "",
});

const actionLoggerStore = useActionLoggerStore();
const request = useSafeFetch();
const route = useRoute();
const { t } = useI18n({
  useScope: "local",
});
const toast = useToast();

const isSubmitting = shallowRef(false);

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
  toast.show({
    description: t("success"),
    type: "success",
  });
  emit("success");
}
</script>

<style scoped>
.error_report_form {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
  width: calc(var(--s-18) - 2 * (var(--s-3) + var(--s-1)));
  max-width: 100%;
  padding: var(--s-3);
}

.report_description :deep(textarea),
.report_submit {
  padding: var(--s-3);
}
</style>
