import { defineNuxtPlugin, onScopeDispose } from "#imports";

import createSessionFetch from "~/utils/fetch/createSessionFetch.js";

import useRequestsStore from "~/stores/requests.js";

/**
 * Cancel browser transports when the current application session ends.
 *
 * @description
 * Install after Pinia and before application setup. Native fetch is the common
 * boundary for safeFetch and nuxt-auth-utils' captured session fetcher. Restore
 * the previous transport and abort the current generation on scope/HMR disposal;
 * server rendering never replaces its shared process transport.
 */
export default defineNuxtPlugin({
  name: "requests",
  dependsOn: [
    "pinia",
  ],
  setup() {
    const requests = useRequestsStore();
    requests.resume();
    const original = globalThis.fetch;
    const managed = createSessionFetch(
      original.bind(globalThis),
      requests.getSignal,
      globalThis.location.origin,
    );
    globalThis.fetch = managed;
    let disposed = false;

    function dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      requests.stop();
      if (globalThis.fetch === managed) {
        globalThis.fetch = original;
      }
    }
    onScopeDispose(dispose);
    if (import.meta.hot) {
      import.meta.hot.dispose(dispose);
    }
  },
});
