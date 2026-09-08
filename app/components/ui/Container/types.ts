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
   * Custom container padding, e.g. `"var(--s-4) var(--s-6)"`
   */
  padding?: string;

  /**
   * Should container border be transparent
   */
  transparentBorder?: boolean;

  /**
   * Should container background be transparent
   */
  transparentBackground?: boolean;

  /**
   * Element to render as, e.g. `"div"` or `"span"` inside buttons
   */
  as?: "div" | "span";

  /**
   * Enable hover-styling on element
   */
  hoverStyling?: boolean;
};
