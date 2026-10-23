import type { PiniaPluginContext } from "pinia";
import { defineNuxtPlugin, useRuntimeConfig } from "#imports";

import type useActiveSpaceStore from "~/stores/spaces/active.js";
import type useSpacesStore from "~/stores/spaces/index.js";
import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

import getActionLogTarget from "~/utils/actionLogger/getTarget.ts";
import sanitizeRoute from "~/utils/actionLogger/sanitizeRoute.ts";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";

/**
 * Install delegated action collection and the browser-console API.
 *
 * @description
 * This client-only plugin hydrates the per-tab store, captures marked clicks
 * before feature handlers run and enriches every action with sanitized route
 * and active-space context. Feature components only provide a stable
 * `data-action-log` target.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig();
  const actionLoggerStore = useActionLoggerStore();

  let activeSpaceStore: ReturnType<typeof useActiveSpaceStore> | null = null;
  let spacesStore: ReturnType<typeof useSpacesStore> | null = null;

  /**
   * Capture space stores when feature components create them.
   *
   * @description
   * The logger must not create `spaces` during Nuxt plugin initialization:
   * that store owns request composables which require a Vue component setup
   * context. A Pinia plugin observes normal store creation without changing its
   * timing or introducing logger imports into feature components.
   *
   * @param context - Pinia store creation context
   */
  function captureSpaceStores(context: PiniaPluginContext) {
    if (context.store.$id === "activeSpace") {
      activeSpaceStore = context.store as ReturnType<
        typeof useActiveSpaceStore
      >;
    } else if (context.store.$id === "spaces") {
      spacesStore = context.store as ReturnType<typeof useSpacesStore>;
    }
  }

  nuxtApp.$pinia.use(captureSpaceStores);

  const configuredValue = config.public["actionLoggerEnabled"];
  actionLoggerStore.hydrate(String(configuredValue) === "true");

  /**
   * Build the fixed action-log entry from current application state.
   *
   * @param target - Stable semantic action target
   * @return Complete action-log entry ready for validation and storage
   */
  function buildAction(target: string): ActionLogEntry {
    const activeSpaceId = activeSpaceStore?.activeId ?? null;
    const fullSpace = spacesStore?.fullSpace ?? null;
    const activeSpace =
      fullSpace?.id === activeSpaceId
        ? fullSpace
        : (spacesStore?.spaces.find((space) => space.id === activeSpaceId) ??
          null);

    return {
      target,

      baseSettings: activeSpace ? JSON.stringify(activeSpace.baseSettings) : "",
      route: sanitizeRoute(nuxtApp.$router.currentRoute.value.path),
      settings:
        activeSpace &&
        "settings" in activeSpace &&
        activeSpace.settings !== null
          ? JSON.stringify(activeSpace.settings)
          : "",
      spaceType: activeSpace?.type ?? null,

      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Record a semantic target when logging is enabled.
   *
   * @param target - Stable semantic action target from markup or console API
   */
  function add(target: string) {
    const normalizedTarget = target.trim();
    if (!(actionLoggerStore.enabled && normalizedTarget)) {
      return;
    }

    actionLoggerStore.add(buildAction(normalizedTarget));
  }

  /**
   * Collect a click from the nearest marked feature element.
   *
   * @param event - Captured document click event
   */
  function clickHandler(event: MouseEvent) {
    if (!actionLoggerStore.enabled) {
      return;
    }

    const target = getActionLogTarget(event.target);
    if (target) {
      add(target);
    }
  }

  document.addEventListener("click", clickHandler, {
    // Capture the source space before the feature handler mutates state.
    capture: true,
  });

  // A shallow array copy prevents callers from reordering store state itself.
  globalThis.betterActionLogger = {
    add,
    disable: actionLoggerStore.disable,
    enable: actionLoggerStore.enable,
    getActions: () => [
      ...actionLoggerStore.actions,
    ],
    isEnabled: () => actionLoggerStore.enabled,
  };

  // Avoid duplicate delegated listeners after a development hot replacement.
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      document.removeEventListener("click", clickHandler, {
        capture: true,
      });
    });
  }
});
