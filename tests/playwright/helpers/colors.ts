import type { Page } from "@playwright/test";

/**
 * Normalize public CSS color tokens using the browser's color parser.
 *
 * @param page - Rendered product page
 * @param tokens - Named CSS custom properties to resolve
 * @return Computed color values indexed by the supplied names
 */
export default function <Key extends string>(
  page: Page,
  tokens: Record<Key, string>,
): Promise<Record<Key, string>> {
  return page.evaluate(
    (
      properties: [
        string,
        string,
      ][],
    ) => {
      const probe = document.createElement("span");
      probe.style.transition = "none";
      document.body.append(probe);
      const colors = Object.fromEntries(
        properties.map(([key, token]) => {
          if (!getComputedStyle(probe).getPropertyValue(token).trim()) {
            throw new Error(`Missing CSS color token: ${token}`);
          }
          probe.style.color = `var(${token})`;
          return [
            key,
            getComputedStyle(probe).color,
          ];
        }),
      );
      probe.remove();
      return colors as Record<Key, string>;
    },
    Object.entries(tokens) as [
      string,
      string,
    ][],
  );
}
