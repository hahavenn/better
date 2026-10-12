# Frontend accessibility

Accessibility is part of every component contract, not a later visual review. Prefer native browser semantics and add ARIA only where native HTML cannot express the interaction.

[[toc]]

## Semantics and names

Use buttons for actions, links for navigation, labels for form controls, headings for document structure, and lists for collections. Do not attach click handlers to generic elements when a native interactive element exists.

Every interactive control needs an accessible name from visible text, `aria-label`, or `aria-labelledby`. Icon-only buttons always require a label. Use the `.a11y_visible` utility for text that should be visually hidden but available to assistive technology.

## Keyboard and focus

Every interaction must work without a pointer. Native controls provide activation semantics automatically; custom widgets must implement the relevant keyboard pattern.

Do not remove focus outlines without an equivalent visible replacement. When UI is removed or replaced, restore focus to a logical control. Dialogs use the shared dialog primitives for focus trapping and restoration. Dynamic list operations must consider where focus moves after insertion or deletion.

## Forms and dynamic state

Associate every input with a label. Link validation messages with `aria-describedby` and expose invalid state with `aria-invalid`. Loading controls and regions communicate their state through the shared UI components rather than visual spinners alone.

Use `aria-live`, `status`, or `alert` only for content that must be announced dynamically. Prefer fixing semantic markup over adding redundant roles.

## Visual accessibility

Use shared palette and status tokens, which provide light and dark scheme values. Effective reduced motion combines `prefers-reduced-motion` with the authenticated user's animation setting. New animations outside the shared transition system require a system fallback, and programmatic motion uses `useReducedMotion`. Loading and other functional indicators remain perceivable in a static form instead of disappearing. Do not rely on color alone to communicate an action or state.
