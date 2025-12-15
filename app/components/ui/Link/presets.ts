import type { LinkUIProps } from "./types";
import SITE_LINKS from "~/constants/links";

type LinkUIPreset = {
  target: LinkUIProps["target"];
  rel?: LinkUIProps["rel"];
  ariaLabel: NonNullable<LinkUIProps["ariaLabel"]>;
  title: NonNullable<LinkUIProps["title"]>;
  to: LinkUIProps["to"];
};

/**
 * All possible link types' presets in project, that can be re-used
 *
 * @description
 * - `home`: represents link to home page of project (root /)
 */
export type LinkPresets = "home" | "auth";

/**
 * Presets for link with pre-defined config and a11y performance
 */
export const LinkUIPresets: Record<LinkPresets, LinkUIPreset> = {
  home: {
    target: "_self",
    rel: ["nofollow"],
    ariaLabel: "Go to home page",
    title: "Go to home page",
    to: SITE_LINKS.HOME,
  },
  auth: {
    target: "_self",
    rel: ["nofollow"],
    ariaLabel: "Go to authenticate page",
    title: "Go to authenticate page",
    to: SITE_LINKS.AUTH,
  },
} as const;
