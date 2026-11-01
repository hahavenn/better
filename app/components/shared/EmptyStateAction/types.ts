import type { RouteLocationRaw } from "vue-router";

export type EmptyStateActionProps = {
  /** Secondary line describing the available action. */
  action: string;

  /** Primary empty-state message. */
  title: string;

  /** Route destination when the action is navigation rather than a local action. */
  to?: RouteLocationRaw;
};
