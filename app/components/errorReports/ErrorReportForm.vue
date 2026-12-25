<template>
  <form
    class="error_report_form"
    @submit.prevent="submit"
  >
    <UiSwitcherSegmented
      v-model="draft.type.value"
      :disabled="draft.isSubmitting.value"
      :title="t('type')"
      :values="REPORT_TYPES"
      @change="logTypeChange"
    >
      <template #error>{{ t("error") }}</template>
      <template #suggestion>{{ t("suggestion") }}</template>
    </UiSwitcherSegmented>
    <UiTextArea
      class="report_description"
      label-visible
      v-model="draft.description.value"
      :disabled="draft.isSubmitting.value"
      :label="t('description')"
      :max-length="MAX_ERROR_REPORT_DESCRIPTION_LENGTH"
      :placeholder="t('description_placeholder')"
      :rows="5"
    />

    <div class="attachments">
      <UiButton
        data-action-log="errorReport.attachments.select"
        no-background
        no-border
        ref="attachmentButtonRef"
        :aria-describedby="limitsId"
        :disabled="
          draft.isSubmitting.value ||
          draft.files.value.length >= MAX_ERROR_REPORT_FILES
        "
        :icon="{
          icon: 'attach_file',
        }"
        @click="attachmentInputRef?.click()"
      >
        {{ t("attach") }}
      </UiButton>
      <input
        hidden
        multiple
        type="file"
        ref="attachmentInputRef"
        :aria-describedby="limitsId"
        :aria-label="t('attach')"
        :disabled="draft.isSubmitting.value"
        @change="selectFiles"
      >
      <p
        class="text_small"
        :id="limitsId"
      >
        {{
          t("limits", {
            count: MAX_ERROR_REPORT_FILES,
            size: formatSize(MAX_ERROR_REPORT_FILE_BYTES, locale),
          })
        }}
      </p>
      <p
        class="attachment_error text_small"
        role="alert"
        v-if="attachmentError"
      >
        {{ attachmentError }}
      </p>
      <ul
        class="attachment_list"
        v-if="draft.files.value.length"
        :aria-label="t('attachments')"
      >
        <li
          class="attachment"
          v-for="(file, index) in draft.files.value"
          :key="index"
        >
          <span class="attachment_name"
            >{{ file.name }}
            <span class="text_small"
              >({{ formatSize(file.size, locale) }})</span
            ></span
          >
          <UiButton
            data-action-log="errorReport.attachments.remove"
            square
            :aria-label="
              t('remove', {
                name: file.name,
              })
            "
            :disabled="draft.isSubmitting.value"
            :icon="{
              icon: 'close',
            }"
            :use-thematic-palette="false"
            @click="removeFile(index)"
          />
        </li>
      </ul>
    </div>

    <UiButton
      class="report_submit"
      data-action-log="errorReport.submit"
      type="submit"
      :disabled="draft.description.value.trim().length === 0"
      :is-loading="draft.isSubmitting.value"
      >{{
        t("submit")
      }}</UiButton
    >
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
import { nextTick, shallowRef, useI18n, useId, useTemplateRef } from "#imports";

import type { ErrorReportFormProps } from "./types.js";

import {
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
  MAX_ERROR_REPORT_FILE_BYTES,
  MAX_ERROR_REPORT_FILES,
  REPORT_TYPES,
} from "~~/shared/constants/errorReports.js";

import formatSize from "~/utils/files/formatSize.js";

import useErrorReportDraft from "~/composables/useErrorReportDraft.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiSwitcherSegmented from "~/components/ui/Switcher/Segmented/UiSwitcherSegmented.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const props = defineProps<ErrorReportFormProps>();
const emit = defineEmits<{
  success: [];
}>();

/**
 * Text model for a standalone form when the parent supplies no draft.
 *
 * @default An empty description
 */
const description = defineModel<string>({
  default: "",
});
const draft = props.draft ?? useErrorReportDraft(description);
const { t, locale } = useI18n({
  useScope: "local",
});
const attachmentError = shallowRef("");
const attachmentInputRef =
  useTemplateRef<HTMLInputElement>("attachmentInputRef");
const attachmentButtonRef = useTemplateRef<InstanceType<typeof UiButton>>(
  "attachmentButtonRef",
);
const limitsId = `report-attachment-limits-${useId()}`;

/**
 * Record an accepted category change without including the selected value.
 */
function logTypeChange() {
  globalThis.betterActionLogger?.add("errorReport.type.change");
}

/**
 * Accept a complete batch only when it fits the remaining attachment limits.
 *
 * @description
 * Clearing the native input allows the user to select the same file again
 * after validation fails or a previously selected file is removed.
 */
function selectFiles() {
  const input = attachmentInputRef.value;
  if (!input) {
    return;
  }
  const selected = Array.from(input.files ?? []);
  input.value = "";
  if (draft.isSubmitting.value || selected.length === 0) {
    return;
  }
  if (draft.files.value.length + selected.length > MAX_ERROR_REPORT_FILES) {
    attachmentError.value = t("too_many", {
      count: MAX_ERROR_REPORT_FILES,
    });
    return;
  }
  if (selected.some((file) => file.size > MAX_ERROR_REPORT_FILE_BYTES)) {
    attachmentError.value = t("too_large", {
      size: formatSize(MAX_ERROR_REPORT_FILE_BYTES, locale.value),
    });
    return;
  }
  globalThis.betterActionLogger?.add("errorReport.attachments.add");
  attachmentError.value = "";
  draft.files.value = [
    ...draft.files.value,
    ...selected,
  ];
}

/**
 * Remove one selected original and restore keyboard focus after rendering.
 *
 * @param index - Zero-based position in the current draft
 * @return Completion after focus restoration or a pending submission guard
 */
async function removeFile(index: number) {
  if (draft.isSubmitting.value) {
    return;
  }
  draft.files.value = draft.files.value.filter(
    (_file, position) => position !== index,
  );
  attachmentError.value = "";
  await nextTick();
  attachmentButtonRef.value?.$el.focus();
}

/**
 * Notify the form owner only after the server accepts the draft.
 *
 * @return Completion of the guarded submission attempt
 */
async function submit() {
  if (await draft.submit()) {
    attachmentError.value = "";
    emit("success");
  }
}
</script>

<style scoped>
.error_report_form {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
  width: 100%;
  max-width: 100%;
  padding: var(--s-3);

  & .report_description :deep(textarea),
  & .report_submit {
    padding: var(--s-3);
  }

  & .attachments {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    min-width: 0;

    & p {
      margin: 0;
    }

    & .attachment_error {
      color: var(--status-error);
    }

    & .attachment_list {
      display: flex;
      flex-direction: column;
      gap: var(--s-3);
      margin: 0;
      padding: 0;
      list-style: none;

      & .attachment {
        display: flex;
        align-items: center;
        gap: var(--s-3);
        min-width: 0;

        & .attachment_name {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
        }
      }
    }
  }
}
</style>
