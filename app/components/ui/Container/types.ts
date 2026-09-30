import type { ComputedRef } from "vue";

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

/**
 * Options of a loading operation registered on the container
 */
export type UiContainerLoadingOptions = {
  /**
   * Whether the operation blocks the container content
   *
   * @description
   * `true` by default: the content becomes `inert` (blocked from clicks and
   * taken out of the tab order) until the operation is finished. Set to
   * `false` for background requests the user does not wait for — only the
   * outline is shown, the content stays interactive
   */
  blocking?: boolean;
};

/**
 * Loading state of a `UiContainer`, exposed to its descendant components
 *
 * @description
 * Reached via `useContainerLoading`. Operations are counted: the outline is
 * shown while at least one of them is running, and the content is blocked
 * while at least one of them is blocking
 */
export type UiContainerLoading = {
  /**
   * Is any loading operation running on the container (the `isLoading` prop
   * included)
   */
  isLoading: ComputedRef<boolean>;

  /**
   * Register a loading operation and get a function that stops it
   *
   * @description
   * Prefer `track` — it stops the operation automatically. Call the returned
   * function exactly once, when the operation is finished
   *
   * @param options - Operation options
   * @return Function that stops the registered operation
   */
  start: (options?: UiContainerLoadingOptions) => () => void;

  /**
   * Run an async operation while the container shows the loading state
   *
   * @description
   * The operation is registered before it starts and stopped in `finally`,
   * so a rejected operation never leaves the outline hanging
   *
   * @template T - Result type of the operation
   * @param operation - Async operation to run
   * @param options - Operation options
   * @return Result of the operation
   */
  track: <T>(
    operation: () => Promise<T>,
    options?: UiContainerLoadingOptions,
  ) => Promise<T>;
};
