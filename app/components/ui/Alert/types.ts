import type { RouteLocationRaw } from "vue-router";

export type UiAlertType = "success" | "info" | "warning" | "error";

type UiAlertBaseProps = {
  /**
   * Semantic appearance of the alert
   *
   * @default "info"
   */
  type?: UiAlertType;
};

type UiAlertBlockProps = {
  href?: never;
  to?: never;
};

type UiAlertExternalLinkProps = {
  /** External URL that makes the whole alert a link. */
  href: string;
  to?: never;
};

type UiAlertInternalLinkProps = {
  href?: never;

  /** Nuxt route destination that makes the whole alert a link. */
  to: RouteLocationRaw;
};

export type UiAlertProps = UiAlertBaseProps &
  (UiAlertBlockProps | UiAlertExternalLinkProps | UiAlertInternalLinkProps);
