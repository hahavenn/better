import type { ComputedRef } from "vue";
import type { RouteLocationRaw } from "vue-router";

import type { UiButtonProps } from "~/components/ui/Button/types.js";
import type { UiIconProps } from "~/components/ui/Icon/types.js";

export type UiNavigationProps = {
  isNavigating?: boolean;
  label: string;
};

export type UiNavigationItemProps = {
  icon?: UiIconProps;
  to: RouteLocationRaw;
};

export type UiNavigationContext = {
  isNavigating: ComputedRef<boolean>;
  navigate: (destination: RouteLocationRaw) => void;
};

export type UiNavigationTriggerProps = Pick<
  UiButtonProps,
  "icon" | "isLoading"
> & {
  open: boolean;
  panelId: string;
};
