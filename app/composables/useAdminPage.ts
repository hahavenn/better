import { onBeforeUnmount, onMounted, shallowRef } from "#imports";

import useContainerLoading from "~/composables/useContainerLoading.js";
import useSafeFetch from "~/composables/useSafeFetch.js";

/**
 * Load a private administrative section and discard responses after navigation.
 *
 * @template T - Section response
 * @param endpoint - Protected list or overview URL
 * @param query - Applied filters, omitted for an unpaginated overview
 * @return Section state, refresh and lifetime for related commands
 */
export default function <T>(
  endpoint: string,
  query?: () => Record<string, string | undefined>,
) {
  const data = shallowRef<T | null>(null);
  const page = shallowRef(1);
  const failed = shallowRef(false);
  const request = useSafeFetch();
  const loading = useContainerLoading();
  const lifetime = new AbortController();
  const signal = lifetime.signal;
  let generation = 0;

  /**
   * Publish only the latest requested page, including after a mutation.
   *
   * @param next - One-based target page, defaulting to the first page
   * @return Completion after releasing the container loading state
   */
  async function refresh(next = 1) {
    if (signal.aborted) {
      return;
    }
    const current = ++generation;
    failed.value = false;
    await loading.track(async () => {
      const result = await request<T>(
        endpoint,
        {
          signal,
          timeout: 20_000,
          query: query
            ? {
                ...query(),
                page: next,
              }
            : {},
        },
        {
          onError: "silent",
        },
      );
      if (signal.aborted || current !== generation) {
        return;
      }
      if (result.ok) {
        data.value = result.data;
        page.value = next;
      } else if (!result.error.cancelled && result.error.code !== 401) {
        data.value = null;
        failed.value = true;
      }
    });
  }
  onMounted(() => refresh());
  onBeforeUnmount(() => lifetime.abort());
  return {
    data,
    page,
    failed,
    request,
    signal,
    refresh,
    loading,
  };
}
