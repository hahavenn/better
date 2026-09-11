import type { InjectionKey } from "vue";

/**
 * Id of the element that labels the dialog, referenced by `aria-labelledby`
 */
export const UiDialogTitleIdKey = Symbol(
  "UiDialogTitleIdKey",
) as InjectionKey<string>;

/**
 * Id of the element that describes the dialog, referenced by `aria-describedby`
 */
export const UiDialogDescriptionIdKey = Symbol(
  "UiDialogDescriptionIdKey",
) as InjectionKey<string>;
