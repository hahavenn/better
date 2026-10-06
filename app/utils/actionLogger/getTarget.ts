/**
 * Resolve a semantic action target from a captured event target.
 *
 * @param eventTarget - Original DOM event target
 * @return Trimmed target of the closest marked element, or `null`
 */
export default function (eventTarget: EventTarget | null): string | null {
  if (!(eventTarget instanceof Element)) {
    return null;
  }

  return (
    eventTarget
      .closest<HTMLElement>("[data-action-log]")
      ?.dataset["actionLog"]?.trim() || null
  );
}
