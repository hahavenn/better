import type { InjectionKey } from "vue";
import type { UiInputProps } from "./types";

export const UiInputSizeKey = Symbol() as InjectionKey<UiInputProps["size"]>