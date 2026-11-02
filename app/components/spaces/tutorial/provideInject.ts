import type { InjectionKey } from "vue";

export const SpaceTutorialEventChannelKey = Symbol(
  "SpaceTutorialEventChannelKey",
) as InjectionKey<{
  emit: (event: string) => void;
  subscribe: (listener: (event: string) => void) => () => void;
}>;
