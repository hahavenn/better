import type { RouteLocationRaw } from "vue-router";

export type EmptyStateActionProps = {
  /**
   * Use the shared thematic palette for the underlying button or link.
   *
   * @default true
   */
  useThematicPalette?: boolean;

  /** Secondary line describing the available action. */
  actionLabel: string;

  /** Primary empty-state message. */
  title: string;

  /** Route destination when the action is navigation rather than a local action. */
  to?: RouteLocationRaw;
};
