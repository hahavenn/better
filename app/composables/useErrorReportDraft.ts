import type { Ref } from "vue";
import { shallowRef, useI18n, useRoute } from "#imports";

import type { ErrorReportDraft } from "~/types/errorReports.js";
import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import { ERROR_REPORTS_ENDPOINT } from "~~/shared/constants/errorReports.js";

import sanitizeRoute from "~/utils/actionLogger/sanitizeRoute.ts";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";

import useSafeFetch from "~/composables/useSafeFetch.ts";
import useToast from "~/composables/useToast.ts";

/**
 * Own a report draft and its request independently of the dialog form.
 *
 * @description
 * Keep the category, text, files and request state for this invocation's
 * lifetime. The owner must outlive the dialog to retain its draft when the
 * form unmounts; reloading the page discards this in-memory state.
 * @param description - Owner-scoped description; defaults to a fresh ref
 * @param onSuccess - Close the owner's report UI after accepted publication
 * @return In-memory draft, pending state and guarded submission operation
 */
export default function (
  description: Ref<string> = shallowRef(""),
  onSuccess?: () => void,
): ErrorReportDraft {
  const type = shallowRef<ErrorReportDraft["type"]["value"]>("error");
  const files = shallowRef<File[]>([]);
  const isSubmitting = shallowRef(false);
  const actions = useActionLoggerStore();
  const request = useSafeFetch();
  const route = useRoute();
  const { t } = useI18n({
    useScope: "global",
  });
  const toast = useToast();

  /**
   * Submit the current draft with its diagnostic context and attachments.
   *
   * @description
   * Ignore disabled, empty or concurrent submissions. Disabling reports does
   * not cancel an already-started request. Retain the draft on failure and
   * clear it only after the server accepts the report.
   * @return Whether the report was accepted
   */
  async function submit(): Promise<boolean> {
    const normalized = description.value.trim();
    if (!actions.enabled || isSubmitting.value || normalized.length === 0) {
      return false;
    }
    // Capture diagnostics at submission time, even if the draft was opened earlier.
    const body = new FormData();
    body.append(
      "report",
      JSON.stringify({
        actions: [
          ...actions.actions,
        ],
        description: normalized,
        type: type.value,
        route: sanitizeRoute(route.path),
        screen: {
          devicePixelRatio: window.devicePixelRatio,
          height: window.screen.height,
          width: window.screen.width,
        },
      }),
    );
    for (const file of files.value) {
      body.append("files", file);
    }
    isSubmitting.value = true;
    try {
      const result = await request<ErrorReportsCreateResponse>(
        ERROR_REPORTS_ENDPOINT,
        {
          body,
          method: "POST",
        },
      );
      if (!result.ok) {
        return false;
      }
      description.value = "";
      type.value = "error";
      files.value = [];
      toast.show({
        description: t("errorReport.sent"),
        type: "success",
      });
      onSuccess?.();
      return true;
    } finally {
      isSubmitting.value = false;
    }
  }
  return {
    description,
    type,
    files,
    isSubmitting,
    submit,
  };
}
