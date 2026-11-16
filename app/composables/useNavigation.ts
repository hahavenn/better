import { readonly, shallowRef } from "vue";
import type { RouteLocationRaw, RouteLocationResolved } from "vue-router";
import { navigateTo, useRoute, useRouter } from "#imports";

type NavigationOptions = {
  beforeNavigate?: (destination: RouteLocationResolved) => void;
  onSelect?: () => void;
};

/**
 * Coordinate repeatable internal navigation for one persistent consumer.
 *
 * @description
 * Instantiate above transient menus. Pending state belongs to this invocation,
 * so closing a menu cannot interrupt cleanup and separate pages share no state.
 *
 * @return Readonly busy state and the navigation dispatcher
 */
export default function () {
  const route = useRoute();
  const router = useRouter();
  const isNavigating = shallowRef(false);

  /**
   * Select a destination and navigate once when its complete address differs.
   *
   * @param destination - Internal Vue Router destination
   * @param options - Selection callback and hook before an actual transition
   * @return Completion of navigation, propagating errors after busy cleanup
   */
  async function navigate(
    destination: RouteLocationRaw,
    options: NavigationOptions = {},
  ): Promise<void> {
    if (isNavigating.value) {
      return;
    }

    const resolvedDestination = router.resolve(destination);
    options.onSelect?.();

    if (route.fullPath === resolvedDestination.fullPath) {
      return;
    }

    isNavigating.value = true;

    try {
      options.beforeNavigate?.(resolvedDestination);
      await navigateTo(destination);
    } finally {
      isNavigating.value = false;
    }
  }

  return {
    isNavigating: readonly(isNavigating),
    navigate,
  };
}
