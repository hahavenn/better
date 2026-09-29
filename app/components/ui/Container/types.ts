/**
 * Gradient variant of the loading outline
 *
 * @description
 * Each number mixes two project palette colors that sit far apart in the
 * spectrum, so they stay distinguishable from each other
 */
export type UiContainerGradientType =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11;

export type UiContainerProps = {
  /**
   * Which side of parent component container is attached to
   */
  attachedTo?: "left" | "top" | "right" | "bottom";

  /**
   * Should container be full height of parent
   */
  fullHeight?: boolean;

  /**
   * Loading state for container
   *
   * @description
   * Paints a moving gradient outline along the container contour and a soft
   * outer glow of the same colors. The content is blocked from interaction
   * (`inert`, so it leaves the tab order and the accessibility tree), while a
   * visually hidden `role="status"` region announces the loading to screen
   * readers. Neither the outline nor the glow changes the container size, so
   * the layout does not shift
   */
  isLoading?: boolean;

  /**
   * Gradient variant of the loading outline
   *
   * @description
   * When not set, a random variant is picked on the client after mount.
   * Has no effect while `isLoading` is `false`
   */
  gradientType?: UiContainerGradientType;

  /**
   * Custom container padding, e.g. `"var(--s-4) var(--s-6)"`
   */
  padding?: string;

  /**
   * Element to render as, e.g. `"div"` or `"span"` inside buttons
   */
  as?: "div" | "span";
};
