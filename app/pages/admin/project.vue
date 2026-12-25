<template>
  <UiSubsections>
    <section class="section">
      <h2>{{ t("title") }}</h2>
      <UiAlert
        type="error"
        v-if="failed"
        >{{
          t("failed")
        }}</UiAlert
      >
      <ul
        class="versions"
        v-if="data"
      >
        <li><strong>Better</strong> {{ data.version }}</li>
        <li><strong>Node.js</strong> {{ data.node }}</li>
        <li><strong>PostgreSQL</strong> {{ data.postgres }}</li>
      </ul>
    </section>
    <section
      class="section"
      v-for="group in groups"
      :key="group.key"
    >
      <h3>{{ t(group.key) }} ({{ group.key }}) · {{ group.items.length }}</h3>
      <table v-if="group.items.length">
        <thead>
          <tr>
            <th scope="col">{{ t("package") }}</th>
            <th scope="col">{{ t("range") }}</th>
            <th scope="col">{{ t("installed") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in group.items"
            :key="item.name"
          >
            <th scope="row">{{ item.name }}</th>
            <td>{{ item.range }}</td>
            <td>{{ item.installed ?? t("missing") }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else>{{ t("empty") }}</p>
    </section>
  </UiSubsections>
</template>
<i18n
  lang="json"
  src="./project.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { computed, useI18n } from "#imports";

import type { ProjectResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import { ADMIN_ENDPOINTS } from "~~/shared/constants/admin.js";

import useAdminPage from "~/composables/useAdminPage.js";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";

const { t } = useI18n({
  useScope: "local",
});
const { data, failed } = useAdminPage<ProjectResponse>(ADMIN_ENDPOINTS.project);
const keys = [
  "dependencies",
  "devDependencies",
] as const;

/**
 * Keep runtime and development dependencies in separate tables.
 */
const groups = computed(() => {
  const project = data.value;
  if (!project) {
    return [];
  }

  return keys.map((key) => ({
    key,
    items: project[key],
  }));
});
</script>
<style
  scoped
  src="../../components/admin/diagnostics.css"
></style>
<style scoped>
.versions {
  display: grid;
  gap: var(--s-3);
  list-style: none;
  padding: 0;
  margin: 0;
}
</style>
