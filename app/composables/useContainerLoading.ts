import { computed, inject } from "vue";

import type { UiContainerLoading } from "~/components/ui/Container/types.js";

import { UiContainerLoadingKey } from "~/components/ui/Container/provideInject.js";

/**
 * No-op release returned when there is no container to control
 */
const NOOP = () => undefined;

/**
 * Control the loading state of the nearest `UiContainer`
 *
 * @description
 * Stateless wrapper over the container loading API: holds no state of its
 * own, so it can be used from any descendant component. Wrap an async
 * operation with `track` to show the container outline while it runs (and to
 * block its content unless `blocking: false` is passed). Outside a
 * `UiContainer` the returned API is safe to call: the outline is simply not
 * shown and `track` just runs the operation
 *
 * @return Loading API of the nearest container, or a no-op fallback
 */
export default function (): UiContainerLoading {
  return inject(UiContainerLoadingKey, {
    isLoading: computed<boolean>(() => false),
    start: () => NOOP,
    track: (operation) => operation(),
  });
}
