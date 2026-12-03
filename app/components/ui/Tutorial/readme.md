# UiTutorial

`UiTutorial` presents an ordered sequence of contextual explanations attached to real page elements. It teleports a gradient outline and a non-modal tooltip to `body`; the page remains available and the highlighted target keeps its native interaction.

## Model, props and events

- `v-model: boolean` — opens or closes the tutorial.
- `steps: readonly UiTutorialStep[]` — ordered steps from `types.ts`.
- `use-thematic-palette?: boolean` — defaults to `true`; resolves the tooltip border from the injected theme.
- `palette?: Palette` — explicit border palette when thematic coloring is disabled or no theme provider exists; without either, the border uses `--surface-default`.
- `target-timeout?: number` — maximum wait in milliseconds for an asynchronously rendered required target. Defaults to `2500`.
- `complete` — emitted after the final step.
- `close` — emitted after Escape or the Close action closes the whole tutorial.
- `error` — emitted as `{ stepId, target }` when a required target cannot be resolved; the tutorial closes first.

## Step contract

Each step has a stable technical `id`, localized `title` and `description`, and a `target` matching the element's `data-tutorial-target` value. `placement` prefers `top`, `right`, `bottom` or `left`; the component selects another side and clamps coordinates when necessary. `optional` skips a missing conditional target without an error. `advanceOnTargetClick` observes a real click inside the active target at document level and advances after the target's normal handler and Vue render tick; an action inside a dropdown may remove its own target without cancelling the transition, and both opening and closing clicks advance when they occur on the active target. `closeOnTargetBlur` closes the tutorial only when external focus loss removes or hides the target during the following Vue render tick; focus moving into the tutorial, focus moving inside a form, or a loading-induced blur while the form remains visible does not close it. `nextAction` controls what Next does before advancing: `activate` (default) clicks the target, `activate-and-wait` clicks it but waits for the consumer to confirm an asynchronous result through `advanceFrom`, `close` clicks only an expanded target (`aria-expanded="true"`), and `none` never clicks it. Actions are dispatched only to a connected visible target; when an input form disappeared after external blur, the tutorial closes instead of activating a missing control.

`nextDisabled` defaults to `false`. When `true`, it disables Next/Finish and prevents its handler from activating the target or completing the step. Consumers update it reactively when required user input becomes valid. It does not block the consumer's explicit `advanceFrom(stepId)` confirmation or a configured real target-click transition. Use `nextAction: "none"` for informational steps that must never trigger the highlighted control.

When a tutorial target opens an `aria-expanded` control, the component remembers its `aria-controls` panel across the following steps. A pointer action on the current target, inside that panel or inside the tutorial is part of the scenario. A pointer action outside those areas, `Escape`, or an external scroll that collapses the panel closes the tutorial. Programmatic target activation and scrolling performed by the tutorial are excluded from this cancellation behavior.

Target values must be stable technical identifiers. Do not derive them from localized labels, CSS classes, entity IDs or user content. When several matching targets exist, the first visible target in document order is used. The resolved target receives `data-tutorial-active="true"` for the lifetime of its step; conditional controls may use this marker to remain visible and interactive until the tutorial moves on, and the component removes it during every transition and cleanup path.

## Interaction and positioning

After a step appears, Next is pressed or the target receives focus, the tutorial briefly centers the tooltip by scrolling the target’s scrollable ancestors and then the page. It waits for stable geometry within a bounded one-second window and permits one correction per visible viewport geometry and resolved placement. If centering changes the fitting side, one further correction for that side is allowed; previously attempted sides are never retried in the same geometry. Scrolling is instant, respects available scroll boundaries, stops at fixed or sticky elements, and never moves focus from the target. Wheel, touch scrolling or an external pointer action cancels centering. Fixed menus remain stationary; when centering is impossible, the tooltip stays clamped to the visible viewport. Position and maximum dimensions use `visualViewport` size and offsets when available, keeping the card inside the visible area as the on-screen keyboard changes it; layout viewport dimensions are the fallback. The tooltip and live announcement are not rendered until the target has been resolved; the outline and tooltip stay hidden until their current geometry is calculated and do not transition between coordinates or visibility states. Unresolved or skipped optional steps therefore cannot leave a brief stale card, and a new step appears immediately at its target. While a step is visible, its target geometry is tracked frame-by-frame so later layout changes are handled even when the element's own size does not change; unchanged measurements do not trigger reactive style updates. Scroll, viewport resize and target/tooltip resize also request positioning. The outline has no pointer events and the tooltip adds no overlay, inert state or focus trap.

The tooltip has a `--s-2` border using the resolved palette’s `border-focus` token, matching `UiDropdown`. Border palette resolution is independent of the buttons.

The tooltip receives focus only when a run opens, announces every step through a polite live region, supports Next/Finish/Close and closes on Escape. It intentionally has no Back action because interactive steps change real interface state and returning would not undo those changes. Close always ends the whole tutorial; missing optional targets are the only steps that are skipped individually. Close has a transparent resting background and a fixed neutral palette, independently of the application theme; Next/Finish uses the shared thematic palette for both its fill and border. Both retain the standard button hover/active colors. Next/Finish is an icon button built from a half-turn `arrow_back` and retains a localized accessible label. Next dispatches the current target's native click before resolving the following step; a form target activates its real submit control instead of clicking the non-interactive form surface. Pointer activation of Next preserves the target's focus until that action is dispatched. Finish and Close do not click the target. Closing restores the initiating focus when that element still exists.

Step advancement is single-flight and bound to the technical id of the step that requested it. Repeated or delayed events from a previous step are ignored instead of advancing a newly resolved step.

## Exposed methods

- `advanceFrom(stepId)` — advances only while the tutorial is open and the identified step is currently active. Feature providers use it after a confirmed asynchronous outcome; stale or unrelated confirmations are ignored.

The outline is rendered only while the current target is connected. It disappears while the next target is being resolved, so an asynchronously removed element never leaves a stale outline at its former coordinates.

Every successfully resolved step picks a random project gradient variant for its outline. Consecutive steps use different variants; the color remains stable while the current step is displayed.

Missing optional targets are skipped. A missing required target is a tutorial configuration error and must be surfaced by the feature-level consumer, normally through an error toast.

Target polling, queued advancement, positioning frames and scroll guards belong to the current tutorial run. Closing, changing steps or unmounting cancels pending work; late target resolution cannot restore focus or scroll. Component-scoped listeners and observers are released on unmount.
