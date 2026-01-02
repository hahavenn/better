import type { LinkRelAttribute } from "~/types/linkRelAttribute";
import type { LinkPresets } from "./presets";

export type LinkUIProps = {
  /**
   * Url where to navigate (NuxtLink attribute binding)
   */
  to?: string;
  target?: HTMLLinkElement["target"];
  title?: HTMLLinkElement["title"];
  rel?: LinkRelAttribute[] | string[];
  ariaLabel?: HTMLLinkElement["ariaLabel"];
  preset?: LinkPresets;
};
