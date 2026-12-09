<template>
  <div />
</template>

<script
  lang="ts"
  setup
>
/**
 * Open the application's server-error screen for manual inspection.
 *
 * @description
 * Raises a fatal 500 error so Nuxt renders the existing error page, including
 * its localized guidance and home navigation, on direct and client navigation.
 */
import { createError } from "#imports";

throw createError({
  fatal: true,
  statusCode: 500,
  statusMessage: "Error page preview",
});
</script>
