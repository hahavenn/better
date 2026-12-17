<template>
  <section :aria-labelledby="headingId">
    <h2 :id="headingId">{{ $t("admin.overview") }}</h2>
  </section>
</template>

<script
  lang="ts"
  setup
>
import { useId } from "vue";

const headingId = useId();
</script>
