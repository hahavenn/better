<template>
  <div></div>
</template>

<script
  lang="ts"
  setup
>
import { navigateTo, useLocalePath, useRoute } from "#imports";

import PATHS from "~/constants/app/paths.js";

const localePath = useLocalePath();
const route = useRoute();

/**
 * Keep the administrative root as an entry alias for the storage section.
 *
 * @description
 * Parent administrative middleware verifies access before this page runs.
 * Replace the temporary root entry while retaining the locale, query and hash.
 */
await navigateTo(
  {
    path: localePath(PATHS.ADMIN_STORAGE),
    query: route.query,
    hash: route.hash,
  },
  {
    replace: true,
  },
);
</script>
