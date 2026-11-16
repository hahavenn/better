import type { Ref, ShallowRef } from "vue";

export type ErrorReportDraft = {
  description: Ref<string>;
  files: ShallowRef<File[]>;
  isSubmitting: ShallowRef<boolean>;
  submit: () => Promise<boolean>;
};
