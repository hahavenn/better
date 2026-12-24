<template>
  <section class="vault">
    <DefineEditor>
      <template v-if="draft">
        <td
          class="selection"
          v-if="!isMobile"
        />
        <component :is="cellTag">
          <UiInput
            autocomplete="off"
            size="--s-13"
            ref="editLogin"
            v-model="draft.login"
            :disabled="ui.busy"
            :label="globalT('spaces.passwords.login')"
            :label-visible="isMobile"
            :placeholder="globalT('spaces.passwords.login')"
          />
        </component>
        <component
          class="cell"
          :is="cellTag"
        >
          <UiInput
            autocomplete="new-password"
            size="--s-13"
            v-model="draft.password"
            :disabled="ui.busy"
            :label="globalT('spaces.passwords.password')"
            :label-visible="isMobile"
            :placeholder="globalT('spaces.passwords.password')"
            :type="showDraft ? 'text' : 'password'"
          />

          <UiButton
            data-action-log="passwords.draft.reveal"
            no-background
            size="--s-13"
            square
            :aria-label="showDraft ? t('hide') : t('show')"
            :icon="{
              icon: showDraft ? 'visibility_off' : 'visibility',
            }"
            @click="showDraft = !showDraft"
          />

          <UiButton
            data-action-log="passwords.generate"
            no-background
            size="--s-13"
            square
            v-if="!draft.id"
            :aria-label="t('generate')"
            :disabled="ui.busy"
            :icon="{
              icon: 'casino',
            }"
            :title="t('generate')"
            @click="
              draft.password = generate();
              showDraft = true;
            "
          />
        </component>
        <component :is="cellTag">
          <UiTextArea
            v-model="draft.description"
            :disabled="ui.busy"
            :error="
              draft.description.length > MAX_PASSWORD_DESCRIPTION
                ? t('length')
                : null
            "
            :label="globalT('spaces.passwords.description')"
            :label-visible="isMobile"
            :placeholder="globalT('spaces.passwords.description')"
            :rows="isMobile ? 5 : 1"
            :save-on-enter="false"
          />
        </component>
        <td
          class="cell actions"
          v-if="!isMobile"
        >
          <UiButton
            data-action-log="passwords.save"
            size="--s-13"
            square
            :aria-label="globalT('action.save')"
            :data-tutorial-target="targets.SAVE"
            :disabled="!canSaveDraft"
            :icon="{
              icon: 'check',
            }"
            :is-loading="ui.busy"
            @click="perform(save)"
          />

          <UiButton
            data-action-log="passwords.discard"
            no-background
            size="--s-13"
            square
            :aria-label="globalT('action.cancel')"
            :disabled="ui.busy"
            :icon="{
              icon: 'close',
            }"
            @click="draft = null"
          />
        </td>
      </template>
    </DefineEditor>

    <DefineMenu v-slot="{ row }">
      <UiDropdown
        align="right"
        :class="{
          mobileMenu: isMobile,
        }"
        :match-trigger-width="isMobile"
        :open="menuId === row.id"
        :side="isMobile ? 'top' : 'bottom'"
        @update:open="menuId = $event ? row.id : null"
      >
        <template #trigger="{ open, panelId, toggle }">
          <UiButton
            aria-haspopup="true"
            data-action-log="passwords.menu.toggle"
            size="--s-13"
            :aria-controls="panelId"
            :aria-expanded="open"
            :aria-label="t('actions')"
            :disabled="blocked"
            :icon="{
              icon: 'more',
            }"
            :is-active="open"
            :no-background="!isMobile"
            :no-border="!isMobile"
            :square="!isMobile"
            @click="toggle"
          >
            <span v-if="isMobile">{{ t("mobileActions") }}</span>
          </UiButton>
        </template>
        <template #default>
          <UiButton
            content-align="left"
            data-action-log="passwords.edit"
            no-background
            no-border
            size="--s-13"
            wrap-text
            :disabled="blocked"
            :icon="{
              icon: 'edit',
            }"
            @click="edit(row)"
          >
            {{ t("menu.edit") }}
          </UiButton>
          <UiButton
            content-align="left"
            data-action-log="passwords.select"
            no-background
            no-border
            size="--s-13"
            wrap-text
            v-if="isMobile && !selectedIds.includes(row.id)"
            :disabled="blocked || contextMode.isBlocked"
            :icon="{
              icon: 'check_box',
            }"
            @click="selectMobileEntry(row.id)"
          >
            {{ t("menu.select") }}
          </UiButton>
          <UiButton
            content-align="left"
            data-action-log="passwords.duplicate"
            no-background
            no-border
            size="--s-13"
            wrap-text
            :disabled="blocked || full"
            :icon="{
              icon: 'copy',
            }"
            @click="
              requestTransfer(
                [
                  row,
                ],
                'duplicate',
              )
            "
          >
            {{ globalT("action.duplicate") }}
          </UiButton>
          <UiButton
            content-align="left"
            no-background
            no-border
            size="--s-13"
            wrap-text
            v-for="action in transferActions"
            :key="action"
            :data-action-log="`passwords.${action}`"
            :disabled="blocked"
            :icon="{
              icon: action === 'copyTo' ? 'copy' : 'move_item',
            }"
            @click="
              requestTransfer(
                [
                  row,
                ],
                action,
              )
            "
          >
            {{
              globalT(action === "copyTo" ? "action.copy_to" : "action.move_to")
            }}
          </UiButton>
          <UiButton
            content-align="left"
            data-action-log="passwords.delete.request"
            no-background
            no-border
            palette="red"
            size="--s-13"
            wrap-text
            :disabled="blocked"
            :icon="{
              icon: 'delete',
              fixedState: true,
              palette: 'red',
              state: 'active',
            }"
            :use-thematic-palette="false"
            @click="
              askDelete([
                row,
              ])
            "
          >
            {{ t("menu.delete") }}
          </UiButton>

          <UiDivider thickness="--s-1" />

          <div class="timestamps">
            <p class="text_small">
              <strong>{{ t("updated") }}</strong>
              <br>
              <DateTimeDisplay
                relative
                :value="row.updatedAt"
              />
            </p>
            <p class="text_small">
              <strong>{{ t("created") }}</strong>
              <br>
              <DateTimeDisplay
                relative
                :value="row.createdAt"
              />
            </p>
          </div>
        </template>
      </UiDropdown>
    </DefineMenu>

    <DefineEntry v-slot="{ row }">
      <component
        class="cell"
        :is="cellTag"
        v-for="field in columns"
        :key="field"
      >
        <div class="fieldValue">
          <strong v-if="isMobile">{{
            globalT(`spaces.passwords.${field}`)
          }}</strong>
          <span class="value">
            {{
              field === "password"
                ? shown?.id === row.id
                  ? shown.password
                  : FIELD_MASK
                : row[field] || "—"
            }}
          </span>
        </div>
        <UiButton
          data-action-log="passwords.reveal"
          no-background
          no-border
          size="--s-13"
          square
          v-if="field === 'password'"
          :aria-label="shown?.id === row.id ? t('hide') : t('show')"
          :disabled="ui.busy"
          :icon="{
            icon: shown?.id === row.id ? 'visibility_off' : 'visibility',
          }"
          @click="perform(() => togglePassword(row))"
        />

        <UiButton
          data-action-log="passwords.copyField"
          no-background
          no-border
          size="--s-13"
          square
          :aria-label="`${t('copy')} · ${globalT(`spaces.passwords.${field}`)}`"
          :disabled="ui.busy"
          :icon="{
            icon: 'copy',
          }"
          :title="`${t('copy')} · ${globalT(`spaces.passwords.${field}`)}`"
          @click="perform(() => copy(row, field))"
        />
      </component>
      <td
        class="cell actions"
        v-if="!isMobile"
      >
        <EntryMenu :row="row" />

        <UiButton
          data-action-log="passwords.delete.request"
          no-background
          no-border
          palette="red"
          size="--s-13"
          square
          :aria-label="globalT('action.delete')"
          :disabled="blocked"
          :icon="{
            icon: 'delete',
            fixedState: true,
            state: 'active',
          }"
          :use-thematic-palette="false"
          @click="
            askDelete([
              row,
            ])
          "
        />
      </td>
    </DefineEntry>

    <div
      class="contents"
      v-if="ui.unlocked || protectedMode"
      :key="ui.unlocked ? 'open' : 'locked'"
      :inert="!ui.unlocked"
    >
      <div class="toolbar">
        <!-- Keep search outside the credential group used by password managers. -->
        <form
          autocomplete="off"
          @submit.prevent
        >
          <UiInput
            autocomplete="off"
            :key="fileDialogOpen ? 'frozen' : 'search'"
            :disabled="!ui.unlocked || ui.busy || draft !== null"
            :label="t('search')"
            :model-value="query"
            :placeholder="t('search')"
            :readonly="fileDialogOpen"
            @update:model-value="updateQuery"
          />
        </form>

        <UiSelect
          listbox-align="right"
          listbox-fixed
          required
          v-model="sort"
          v-bind="sortTriggerProps"
          :disabled="!ui.unlocked || blocked"
          :label="isMobile && sort ? `${t('sort')}, ${sort.name}` : t('sort')"
          :options="options"
          @update:model-value="sortChanged"
        />
      </div>

      <p
        role="alert"
        v-if="ui.unlocked && failure && (!dialog || isDeleteDialog)"
      >
        {{ failure }}
      </p>
      <template v-if="ui.unlocked && !loading && !hasEntries">
        <div
          class="emptyAction"
          v-if="ui.summary?.count === 0"
        >
          <EmptyStateAction
            data-action-log="passwords.add"
            :action-label="t('empty')"
            :data-tutorial-target="isMobile ? targets.ADD : undefined"
            :disabled="ui.busy"
            :title="globalT('spaces.empty_title')"
            @activate="add()"
          />
        </div>
        <p
          class="noResults"
          v-else
        >
          {{ t("noResults") }}
        </p>
      </template>
      <div
        class="tableFrame"
        v-if="hasEntries"
        :data-tutorial-target="ui.unlocked ? targets.TABLE : undefined"
        :style="{
          '--password-table-border-color': tableBorderColor,
        }"
      >
        <table :aria-label="t('table')">
          <thead class="header">
            <tr class="grid">
              <th scope="col">
                <span class="a11y_visible">{{ t("select") }}</span>
              </th>
              <th
                scope="col"
                v-for="field in columns"
                :key="field"
                :aria-sort="field === 'login' ? loginOrder : undefined"
                :class="{
                  loginHeader: field === 'login',
                }"
              >
                <UiButton
                  class="loginSort"
                  content-align="left"
                  data-action-log="passwords.sort"
                  no-background
                  no-border
                  size="--s-13"
                  v-if="field === 'login'"
                  :disabled="blocked"
                  v-bind="loginSortIconProps"
                  :is-active="Boolean(loginOrder)"
                  :title="loginOrder === 'ascending' ? t('za') : t('az')"
                  @click="toggleLoginSort"
                >
                  <span class="loginLabel">{{
                    globalT("spaces.passwords.login")
                  }}</span>
                </UiButton>
                <template v-else>
                  {{ globalT(`spaces.passwords.${field}`) }}
                </template>
              </th>
              <th scope="col">
                <span class="a11y_visible">{{ t("actions") }}</span>
              </th>
            </tr>
          </thead>
          <!-- Build the locked view from the summary count alone. -->
          <tbody v-if="!ui.unlocked">
            <tr
              class="grid record"
              v-for="n in ui.summary?.count ?? 0"
              :key="n"
            >
              <template v-if="isMobile">
                <td class="compactLogin">{{ FIELD_MASK }}</td>
                <td class="cell">
                  <UiIcon
                    class="maskIcon"
                    icon="more"
                    :palette="palette"
                  />
                </td>
              </template>
              <template v-else>
                <td class="selection">
                  <UiIcon
                    class="maskIcon"
                    icon="check_box_outline_blank"
                    :palette="palette"
                  />
                </td>
                <td
                  class="cell"
                  v-for="field in columns"
                  :key="field"
                >
                  <span class="value">{{ FIELD_MASK }}</span>
                  <UiIcon
                    class="maskIcon"
                    icon="visibility"
                    v-if="field === 'password'"
                    :palette="palette"
                  />
                  <UiIcon
                    class="maskIcon"
                    icon="copy"
                    :palette="palette"
                  />
                </td>
                <td class="cell actions">
                  <UiIcon
                    class="maskIcon"
                    icon="more"
                    :palette="palette"
                  />
                  <UiIcon
                    class="maskIcon"
                    icon="delete"
                    palette="red"
                  />
                </td>
              </template>
            </tr>
          </tbody>
          <tbody
            v-else
            ref="tableBody"
          >
            <template
              v-for="(row, index) in list"
              :key="row.id"
            >
              <tr
                class="grid editing"
                v-if="!isMobile && draft && draft.id === row.id"
                :data-tutorial-target="targets.EDITOR"
              >
                <EntryEditor />
              </tr>
              <tr
                class="grid record"
                v-else
                :data-tutorial-target="index === 0 ? targets.ROW : undefined"
              >
                <td
                  class="selection"
                  v-if="!isMobile || selection.isActive.value"
                >
                  <UiCheckbox
                    data-action-log="passwords.select"
                    fit-content
                    :aria="{
                      label: t('select'),
                    }"
                    :disabled="blocked"
                    :model-value="selectedIds.includes(row.id)"
                    @update:model-value="toggleSelection(row.id)"
                  />
                </td>
                <template v-if="isMobile">
                  <td class="compactLogin">
                    {{ row.login?.trim() ? row.login : t("noLogin") }}
                  </td>
                  <td>
                    <UiButton
                      aria-haspopup="dialog"
                      data-action-log="passwords.details"
                      no-background
                      no-border
                      size="--s-13"
                      square
                      :aria-label="t('details')"
                      :disabled="blocked"
                      :icon="{
                        icon: 'more',
                      }"
                      @click="detailId = row.id"
                    />
                  </td>
                </template>
                <EntryContent
                  v-else
                  :row="row"
                />
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <UiButton
        data-action-log="passwords.addEnd"
        v-if="isMobile && ui.summary?.count"
        :data-tutorial-target="ui.unlocked ? targets.ADD : undefined"
        :disabled="!ui.unlocked || blocked || full"
        :icon="{
          icon: 'add',
        }"
        @click="add(true)"
        >{{
          globalT("spaces.passwords.add")
        }}</UiButton
      >
    </div>

    <div
      class="unlockPanel"
      v-if="!ui.unlocked && protectedMode"
    >
      <form
        class="prompt"
        @submit.prevent="perform(unlock)"
      >
        <UiInput
          autocomplete="off"
          label-visible
          type="password"
          ref="masterInput"
          v-model="master"
          :disabled="ui.busy"
          :error="masterError"
          :label="t('prompt')"
          :submit-on-enter="true"
          @update:model-value="masterError = null"
        />

        <UiAlert
          type="error"
          v-if="failure"
        >
          {{ failure }}
        </UiAlert>

        <UiButton
          data-action-log="passwords.unlock"
          type="submit"
          :disabled="!master"
          :is-loading="ui.busy"
          >{{
            globalT("spaces.passwords.unlock")
          }}</UiButton
        >
      </form>
    </div>
    <template v-if="ui.unlocked">
      <UiDialog
        close-action-log="passwords.details.close"
        fullscreen
        v-if="isMobile && (draft || detailRow)"
        :is-loading="ui.busy"
        :model-value="true"
        @update:model-value="closeMobileEntry"
      >
        <template #header="{ titleId }">
          <h2 :id="titleId">
            {{
              draft
                ? draft.id
                  ? t("menu.edit")
                  : globalT("spaces.passwords.add")
                : t("entry")
            }}
          </h2>
        </template>
        <template
          v-if="draft"
          #primary-action
        >
          <UiButton
            data-action-log="passwords.save"
            :data-tutorial-target="targets.SAVE"
            :disabled="!canSaveDraft"
            :is-loading="ui.busy"
            @click="perform(save)"
          >
            {{ globalT("action.save") }}
          </UiButton>
        </template>
        <template #actions>
          <UiButton
            data-action-log="passwords.discard"
            no-background
            v-if="draft"
            :disabled="ui.busy"
            @click="closeMobileEntry"
          >
            {{ t("cancelEdit") }}
          </UiButton>
          <div
            class="entryFooter"
            v-else-if="detailRow"
          >
            <EntryMenu :row="detailRow" />
          </div>
        </template>
        <div
          class="mobileEntry editing"
          v-if="draft"
          :data-tutorial-target="targets.EDITOR"
        >
          <EntryEditor />
        </div>
        <div
          class="mobileEntry"
          v-else-if="detailRow"
        >
          <EntryContent :row="detailRow" />
        </div>
        <p
          role="alert"
          v-if="failure"
        >
          {{ failure }}
        </p>
      </UiDialog>

      <SelectionActions
        delete-action-log="passwords.selection.delete"
        reset-action-log="passwords.selection.clear"
        v-if="selection.isActive.value"
        v-model:open="selectionOpen"
        :delete-action="deleteSelected"
        :is-loading="ui.busy"
        :selected-count="selectedIds.length"
        @reset="selection.reset"
      >
        <UiButton
          content-align="left"
          no-background
          no-border
          size="--s-13"
          wrap-text
          v-for="action in transferActions"
          :key="action"
          :data-action-log="`passwords.selection.${action}`"
          :disabled="!canUseSelection"
          :icon="{
            icon: action === 'copyTo' ? 'copy' : 'move_item',
          }"
          @click="requestTransfer(selectedRows, action)"
        >
          {{
            globalT(action === "copyTo" ? "action.copy_to" : "action.move_to")
          }}
        </UiButton>

        <UiButton
          content-align="left"
          data-action-log="passwords.selection.duplicate"
          no-background
          no-border
          size="--s-13"
          wrap-text
          :disabled="!canUseSelection || selectedRows.length > available"
          :icon="{
            icon: 'copy',
          }"
          @click="requestTransfer(selectedRows, 'duplicate')"
        >
          {{ globalT("action.duplicate") }}
        </UiButton>

        <UiButton
          content-align="left"
          data-action-log="passwords.selection.delete"
          no-background
          no-border
          palette="red"
          size="--s-13"
          :disabled="!canUseSelection"
          :icon="{
            icon: 'delete',
            fixedState: true,
            palette: 'red',
            state: 'active',
          }"
          :use-thematic-palette="false"
          @click="deleteSelected"
        >
          {{ globalT("action.delete") }}
        </UiButton>
      </SelectionActions>
      <UiConfirmDialog
        type="danger"
        v-if="isDeleteDialog"
        v-model="dialogOpen"
        :cancel-label="globalT('action.cancel')"
        :confirm-action-log="
          dialog === 'deleteAll'
            ? 'passwords.deleteAll.confirm'
            : 'passwords.delete.confirm'
        "
        :confirm-label="globalT('action.delete')"
        :description="
          dialog === 'deleteAll' && pendingEntries.length > rows.length
            ? t('deleteAllWithHiddenEntries')
            : t('irreversible')
        "
        :is-loading="ui.busy"
        :title="deleteTitle"
        @confirm="perform(remove)"
      />

      <CreateSpace
        v-if="creatingDestination"
        :initial-type="SPACE_TYPES.PASSWORDS"
        :transfer="transferToCreatedSpace"
        @close="creatingDestination = false"
      />
      <UiDialog
        v-else-if="
          dialog === 'move' || dialog === 'copyTo' || dialog === 'protection'
        "
        v-model="dialogOpen"
        :is-loading="ui.busy"
      >
        <template #header="{ titleId }"
          ><h2 :id="titleId">{{ title }}</h2></template
        >
        <fieldset
          class="form"
          :disabled="ui.busy"
        >
          <template v-if="dialog === 'protection'">
            <UiInput
              autocomplete="off"
              label-visible
              type="password"
              v-if="protectedMode"
              v-model="currentPassword"
              :error="masterError"
              :label="t('old')"
              @update:model-value="masterError = null"
            />

            <UiCheckbox
              data-action-log="passwords.master.remove"
              v-if="protectedMode"
              v-model="disableProtection"
              :disabled="ui.busy"
              :label="t('disable')"
            />
            <template v-if="!disableProtection">
              <UiInput
                autocomplete="new-password"
                label-visible
                type="password"
                v-model="master"
                :label="t('new')"
              />

              <UiInput
                autocomplete="new-password"
                label-visible
                type="password"
                v-model="repeat"
                :label="t('repeat')"
              />

              <UiAlert type="info">{{ t("warning") }}</UiAlert>
            </template>

            <UiAlert
              type="info"
              v-else
              >{{
                t("account")
              }}</UiAlert
            >
            <span v-if="ui.busy && progress"
              >{{ progress }} / {{ ui.summary?.count }}</span
            >
          </template>
          <template v-else>
            <SpaceTransferFields
              v-model="destination"
              :create-action-log="`passwords.${dialog}.createSpace`"
              :operation="dialog === 'move' ? 'move' : 'copy'"
              :options="destinations"
              :pending="ui.busy"
              @create="createDestination"
            />

            <UiInput
              autocomplete="off"
              label-visible
              type="password"
              v-if="target?.mode === 'master'"
              v-model="currentPassword"
              :error="masterError"
              :label="t('target')"
              @update:model-value="masterError = null"
            />

            <p
              role="alert"
              v-if="target && pendingEntries.length > targetAvailable"
            >
              {{
                t("capacity", {
                  count: pendingEntries.length,
                  available: targetAvailable,
                })
              }}
            </p>
          </template>

          <p
            role="alert"
            v-if="failure"
          >
            {{ failure }}
          </p>
        </fieldset>

        <template #actions
          ><UiButton
            data-action-log="passwords.dialog.cancel"
            no-background
            :disabled="ui.busy"
            @click="closeDialog"
            >{{
              globalT("action.cancel")
            }}</UiButton
          ></template
        >
        <template #primary-action
          ><UiButton
            data-action-log="passwords.dialog.confirm"
            v-if="dialog === 'protection' || destinations.length"
            :disabled="!canConfirm"
            :is-loading="ui.busy"
            @click="perform(confirm)"
            >{{
              t("confirm")
            }}</UiButton
          ></template
        >
      </UiDialog>

      <FileDialog
        v-if="dialog === 'import' || dialog === 'export'"
        :count="ui.summary?.count ?? 0"
        :mode="dialog"
        :session="session"
        :space-id="props.spaceId"
        @close="closeDialog"
        @done="fileDone"
      />
    </template>
  </section>
</template>

<i18n
  lang="json"
  src="./PasswordSpace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  defineAsyncComponent,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import {
  createReusableTemplate,
  onBeforeRouteLeave,
  useElementSize,
  useEventListener,
  useI18n,
} from "#imports";

import type { UiButtonProps } from "~/components/ui/Button/types.js";
import type {
  UiSelectOption,
  UiSelectProps,
} from "~/components/ui/Select/types.js";
import type {
  PasswordEntryFields,
  PasswordEntryIdentity,
  PasswordEntryRow,
  PasswordVaultProtection,
} from "~~/shared/types/spaces/values/passwords/index.js";
import type { PasswordSpaceProps } from "./types.js";

import autoGeneratedDefaultPalette from "~/constants/color/autoGeneratedDefaultPalette.js";
import targets from "~/constants/spaces/tutorialTargets/passwords.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import {
  MAX_PASSWORD_DESCRIPTION,
  MAX_PASSWORD_ENTRIES,
} from "~~/shared/constants/spaces/values/passwords/limits.js";

import createPasswordClient from "~/utils/spaces/passwords/client/index.js";
import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";
import generate from "~/utils/spaces/passwords/generate.js";

import useContextModeStore from "~/stores/contextMode.js";
import useSpacesStore from "~/stores/spaces/index.js";
import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import useBreakpoints from "~/composables/useBreakpoints.js";
import useContainerLoading from "~/composables/useContainerLoading.js";
import usePasswordTable from "~/composables/usePasswordTable.js";
import useSafeFetch from "~/composables/useSafeFetch.js";
import useSelectionContext from "~/composables/useSelectionContext.js";
import useToast from "~/composables/useToast.js";
import useUiPalette from "~/composables/useUiPalette.js";

import { SpaceTutorialEventChannelKey } from "../../tutorial/provideInject.js";

import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";
import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";
import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import CreateSpace from "~/components/spaces/CreateSpace.vue";
import SpaceTransferFields from "~/components/spaces/SpaceTransferFields.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const FileDialog = defineAsyncComponent(() => import("./FileDialog.vue"));
const props = defineProps<PasswordSpaceProps>();
const ui = usePasswordsUiStore();
const life = ui.lifetime();
const spaces = useSpacesStore();
const request = useSafeFetch();
const containerLoading = useContainerLoading();
const toast = useToast();
const { t: globalT } = useI18n({
  useScope: "global",
});

const { t, locale } = useI18n({
  useScope: "local",
});

const tutorial = inject(SpaceTutorialEventChannelKey, null);
const { isMobile } = useBreakpoints();
const cellTag = computed(() => (isMobile.value ? "div" : "td"));
const [DefineEditor, EntryEditor] = createReusableTemplate();
const [DefineMenu, EntryMenu] = createReusableTemplate<{
  row: PasswordEntryRow;
}>({
  inheritAttrs: false,
});
const [DefineEntry, EntryContent] = createReusableTemplate<{
  row: PasswordEntryRow;
}>({
  inheritAttrs: false,
});

const palette = useUiPalette({}, autoGeneratedDefaultPalette);
const tableBorderColor = computed(
  () => `var(--plt-${palette.value}-border-default)`,
);

const FIELD_MASK = "********";
const SEARCH_DELAY_MS = 180;

const columns = [
  "login",
  "password",
  "description",
] as const;

const transferActions = [
  "copyTo",
  "move",
] as const;

const options = computed<UiSelectOption[]>(() => [
  {
    id: "dateDesc",
    icon: "calendar_clock",
    name: t("newest"),
  },
  {
    id: "dateAsc",
    icon: "calendar_clock",
    name: t("oldest"),
  },
  {
    id: "loginAsc",
    icon: "sort_by_alpha",
    name: t("az"),
  },
  {
    id: "loginDesc",
    icon: "sort_by_alpha",
    name: t("za"),
  },
]);

const sort = shallowRef<UiSelectOption | null>(options.value[0] ?? null);

const sortTriggerProps = computed<
  Pick<UiSelectProps, "icon" | "fitContent" | "selectedName">
>(() =>
  isMobile.value
    ? {
        fitContent: true,
        selectedName: "",
        icon: {
          icon: "sort",
          scale: 0.8,
        },
      }
    : {},
);

const loginOrder = computed(() => {
  if (sort.value?.id === "loginAsc") {
    return "ascending";
  }

  return sort.value?.id === "loginDesc" ? "descending" : undefined;
});

const loginSortIconProps = computed<Pick<UiButtonProps, "icon">>(() => {
  if (!loginOrder.value) {
    return {};
  }

  return {
    icon: {
      icon:
        loginOrder.value === "ascending" ? "arrow_upward" : "arrow_downward",
    },
  };
});

/**
 * Start with ascending logins after date sorting, then reverse the order.
 */
function toggleLoginSort() {
  if (blocked.value) {
    return;
  }

  const id = loginOrder.value === "ascending" ? "loginDesc" : "loginAsc";
  const option = options.value.find((item) => item.id === id);

  if (option) {
    sort.value = option;
  }
}

function sortChanged() {
  globalThis.betterActionLogger?.add("passwords.sort");
}

const query = shallowRef("");

const master = shallowRef("");
const currentPassword = shallowRef("");
const repeat = shallowRef("");
const masterError = shallowRef<string | null>(null);
const failure = shallowRef("");
const disableProtection = shallowRef(false);
const showDraft = shallowRef(false);
const appendDraft = shallowRef(false);
const selectionOpen = shallowRef(false);

const tableBody = useTemplateRef<HTMLTableSectionElement>("tableBody");
const masterInput = useTemplateRef<InstanceType<typeof UiInput>>("masterInput");
const editLogin = useTemplateRef<InstanceType<typeof UiInput>>("editLogin");

const contextMode = useContextModeStore();
const selection = useSelectionContext();
const { selectedIds } = selection;
const { rows, loading, clear, load, filter, cancelSearch, getAllRows } =
  usePasswordTable();
const progress = shallowRef(0);

const shown = shallowRef<{
  id: string;
  password: string;
} | null>(null);

const draft = ref<
  | (PasswordEntryFields & {
      id: string;
      version: number;
    })
  | null
>(null);

const canSaveDraft = computed(
  () =>
    draft.value !== null &&
    Boolean(draft.value.password) &&
    draft.value.description.length <= MAX_PASSWORD_DESCRIPTION,
);

const protection = shallowRef<PasswordVaultProtection | null>(null);
const target = shallowRef<PasswordVaultProtection | null>(null);
const available = computed(
  () => MAX_PASSWORD_ENTRIES - (ui.summary?.count ?? 0),
);
const full = computed(() => available.value <= 0);
const blocked = computed(
  () => ui.busy || Boolean(draft.value) || loading.value,
);

const protectedMode = computed(() => protection.value?.mode === "master");

const dialog = shallowRef<
  | "delete"
  | "deleteAll"
  | "move"
  | "copyTo"
  | "protection"
  | "import"
  | "export"
  | null
>(null);

const fileDialogOpen = computed(
  () => dialog.value === "import" || dialog.value === "export",
);

/**
 * Ignore autofill events while file credentials are being entered.
 *
 * @description
 * The keyed input restores the saved query on close even when a password
 * manager changed the native input without emitting an event.
 * @param value - Proposed search text
 */
function updateQuery(value: string) {
  if (!fileDialogOpen.value) {
    query.value = value;
  }
}

const selectedRows = computed(() =>
  rows.value.filter((row) => selectedIds.value.includes(row.id)),
);
const canUseSelection = computed(
  () =>
    !blocked.value &&
    selectedRows.value.length > 0 &&
    selectedRows.value.length === selectedIds.value.length,
);
const pendingEntries = shallowRef<PasswordEntryIdentity[]>([]);
const isDeleteDialog = computed(
  () => dialog.value === "delete" || dialog.value === "deleteAll",
);
const deleteTitle = computed(() => {
  const count = pendingEntries.value.length;

  if (dialog.value === "deleteAll") {
    return t("confirmDeleteAll", {
      count,
    });
  }

  return count === 1
    ? t("confirmDelete")
    : t("confirmDeleteSelected", {
        count,
      });
});

const targetAvailable = computed(
  () => MAX_PASSWORD_ENTRIES - (target.value?.count ?? 0),
);
const creatingDestination = shallowRef(false);
const destination = shallowRef<UiSelectOption | null>(null);
const destinations = computed(() =>
  spaces.unarchivedSpaces
    .filter((s) => s.type === SPACE_TYPES.PASSWORDS && s.id !== props.spaceId)
    .map((s, i) => ({
      id: s.id,
      name: s.name || `${globalT("spaces.untitled")} ${i + 1}`,
    })),
);

const title = computed(() => {
  if (dialog.value === "protection") {
    return protectedMode.value ? t("change") : t("enable");
  }

  return t(dialog.value === "move" ? "move" : "copyTo");
});

const dialogOpen = computed({
  get: () => Boolean(dialog.value),
  set: (open) => {
    if (!open) {
      closeDialog();
    }
  },
});

const canConfirm = computed(() => {
  if (dialog.value === "protection") {
    return (
      (!protectedMode.value || Boolean(currentPassword.value)) &&
      (disableProtection.value ||
        (Boolean(master.value) && master.value === repeat.value))
    );
  }

  return (
    target.value &&
    pendingEntries.value.length > 0 &&
    pendingEntries.value.length <= targetAvailable.value &&
    (target.value.mode === "server" || Boolean(currentPassword.value))
  );
});

// Older browsers need a fresh measurement after the text or its wrapping
// width changes. Reset the height first so deleting text can shrink the row.
if (
  import.meta.client &&
  !globalThis.CSS?.supports?.("field-sizing: content")
) {
  const { width: tableBodyWidth } = useElementSize(tableBody, undefined, {
    box: "border-box",
  });

  watch(
    [
      () => draft.value?.description,
      tableBodyWidth,
      isMobile,
    ],
    () => {
      const textarea = tableBody.value?.querySelector("textarea");

      if (textarea) {
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    },
    {
      flush: "post",
    },
  );
}

const list = computed(() => {
  if (isMobile.value || !draft.value || draft.value.id) {
    return rows.value;
  }

  const blank: PasswordEntryRow = {
    id: "",
    login: null,
    password: null,
    description: null,
    version: 0,
    createdAt: "",
    updatedAt: "",
  };
  return appendDraft.value
    ? [
        ...rows.value,
        blank,
      ]
    : [
        blank,
        ...rows.value,
      ];
});

const hasEntries = computed(() =>
  ui.unlocked ? list.value.length > 0 : Boolean(ui.summary?.count),
);

const menuId = shallowRef<string | null>(null);
const detailId = shallowRef<string | null>(null);
const detailRow = computed(() =>
  rows.value.find((row) => row.id === detailId.value),
);

/**
 * Clear revealed credentials when leaving the card or switching layouts.
 * Keep the draft when resizing so editing can continue in the other layout.
 */
function closeDetails() {
  detailId.value = null;
  menuId.value = null;
  shown.value = null;
}

/**
 * Discard unsaved mobile edits when the user dismisses the dialog.
 */
function closeMobileEntry() {
  draft.value = null;
  closeDetails();
}

watch(isMobile, closeDetails);

let owner = new AbortController();
let currentApi = createPasswordClient(request, props.spaceId, owner.signal);
let key: Uint8Array<ArrayBuffer> | null = null;
let channel: BroadcastChannel | null = null;
let debounce: ReturnType<typeof setTimeout> | undefined;

/**
 * Capture the current access revisions and cancellation signal.
 *
 * @return Request access scoped to this opening
 * @throws If the space is locked or its owner has been released
 */
function session() {
  owner.signal.throwIfAborted();

  if (!(ui.summary && ui.unlocked)) {
    throw new Error("cancelled");
  }

  return {
    api: currentApi,
    auth: currentApi.getAccess(ui.summary, key),
    signal: owner.signal,
  };
}

function closeDialog() {
  if (
    dialog.value === "protection" ||
    dialog.value === "copyTo" ||
    dialog.value === "move"
  ) {
    failure.value = "";
  }

  masterError.value = null;
  creatingDestination.value = false;
  dialog.value = null;
  target.value = null;
  destination.value = null;
  pendingEntries.value = [];
  currentPassword.value = "";
  master.value = "";
  repeat.value = "";
  disableProtection.value = false;
}

/**
 * End the current opening and remove sensitive state from the view.
 *
 * @description
 * Abort work before clearing the key, rows, draft and dialogs so late
 * responses cannot restore a closed view.
 */
function lock() {
  closeDetails();
  owner.abort();
  clearTimeout(debounce);
  key?.fill(0);
  key = null;

  ui.unlocked = false;
  ui.busy = false;
  draft.value = null;
  failure.value = "";
  closeDialog();

  clear();
  progress.value = 0;
  selection.reset();
  selectionOpen.value = false;
  query.value = "";
  sort.value = options.value[0] ?? null;
}

/**
 * Route opening failures to a toast and credential errors to their form.
 *
 * @description
 * A request can fail after the key has already been opened. Keep those
 * failures in the form without marking the master password as invalid.
 * @param error - Local operation error or safe HTTP status from the vault client
 */
function report(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError") {
    return;
  }

  const code = error instanceof Error ? error.message : "error";

  if (code === "clipboard") {
    toast.show({
      type: "error",
      description: t("copyFailed"),
    });
    return;
  }

  if (code === "cancelled" || code === "401") {
    return;
  }

  if (!(ui.unlocked || protectedMode.value)) {
    toast.show({
      type: "error",
      description: globalT("errors.load_failed"),
    });
    return;
  }

  if (code === "wrong") {
    masterError.value = t("wrong");
    return;
  }

  const isUnlocking = protectedMode.value && !ui.unlocked;

  switch (code) {
    case "kdf":
      failure.value = t("kdf");
      break;
    case "403":
      failure.value = t("accessDenied");
      break;
    case "409":
      failure.value = t("stale");
      break;
    case "0":
      failure.value = t("offline");
      break;
    case "incomplete":
      failure.value = t("incomplete");
      break;
    case "invalid":
      failure.value = t(isUnlocking ? "invalidKey" : "error");
      break;
    default:
      failure.value = t(isUnlocking ? "unlockFailed" : "error");
  }
}

/**
 * Serialize user actions while keeping manual locking available.
 *
 * @param fn - Work owned by the current opening
 */
async function perform(fn: () => Promise<void>) {
  if (ui.busy) {
    return;
  }

  const signal = owner.signal;
  ui.busy = true;
  masterError.value = null;
  failure.value = "";

  try {
    // Keep the lock button available during cancellable requests.
    await containerLoading.track(fn, {
      blocking: false,
    });
  } catch (error) {
    if (signal.aborted) {
      return;
    }

    if (
      error instanceof Error &&
      (error.message === "409" ||
        error.message === "403" ||
        error.message === "404")
    ) {
      await validateRevision();
    }

    if (!signal.aborted) {
      report(error);
    }
  } finally {
    if (!signal.aborted) {
      ui.busy = false;
    }
  }
}

/**
 * Replace the table after a mutation or a revision change in another tab.
 *
 * @param metadata - Protection information already checked on window focus
 */
async function refresh(metadata?: PasswordVaultProtection) {
  const { api, auth, signal } = session();
  const latest = metadata ?? (await api.getProtection());
  signal.throwIfAborted();

  if (latest.wrappingRevision !== auth.wrappingRevision) {
    restart();
    return;
  }

  await load(api, api.getAccess(latest, key), signal);
  signal.throwIfAborted();
  clearTimeout(debounce);
  setProtection(latest);
  resetView();
  await applyFilter();

  if (!signal.aborted) {
    await updateMetadata();
  }
}

/**
 * Refresh the active space's modification time and vault summary.
 */
async function updateMetadata() {
  await spaces.fetchFull(props.spaceId, {
    onError: "silent",
  });
}

/**
 * Reset row-specific controls before replacing the visible results.
 */
function resetView() {
  closeDetails();
  selection.reset();
}

function applyFilter() {
  return filter(query.value, sort.value?.id ?? "dateDesc", locale.value);
}

/**
 * Publish the unlocked state only after the complete list confirms access.
 *
 * @param secret - Owned data key, or null for a server-managed vault
 */
async function enter(secret: Uint8Array<ArrayBuffer> | null) {
  key = secret;
  const { signal } = owner;

  if (!ui.summary) {
    secret?.fill(0);
    key = null;
    return;
  }

  try {
    await load(currentApi, currentApi.getAccess(ui.summary, key), signal);
    signal.throwIfAborted();
    await applyFilter();
    signal.throwIfAborted();
    ui.unlocked = true;
  } catch (error) {
    if (!signal.aborted) {
      secret?.fill(0);
      key = null;
      clear();
    }
    throw error;
  }
}

async function unlock() {
  const metadata = protection.value;

  if (!(metadata?.envelope && master.value)) {
    return;
  }

  const { signal } = owner;
  const password = master.value;
  master.value = "";
  const raw = await passwordCrypto.openKey(
    metadata.cryptoContextId,
    metadata.envelope,
    password,
    owner.signal,
  );

  if (signal.aborted) {
    raw.fill(0);
    return;
  }

  await enter(raw);
}

function setProtection(metadata: PasswordVaultProtection) {
  const { mode, count, wrappingRevision, contentRevision, generation } =
    metadata;
  protection.value = metadata;
  ui.summary = {
    mode,
    count,
    wrappingRevision,
    contentRevision,
    generation,
  };
}

/**
 * Reload protection metadata under a fresh cancellation signal.
 *
 * @description
 * Server-managed vaults open automatically. Master-protected vaults wait for
 * input unless a one-time creation handoff matches.
 */
function restart() {
  lock();
  ui.summary = null;
  protection.value = null;
  owner = new AbortController();
  currentApi = createPasswordClient(request, props.spaceId, owner.signal);
  const { signal } = owner;
  perform(async () => {
    const metadata = await currentApi.getProtection();
    signal.throwIfAborted();
    setProtection(metadata);
    const pending = life.take(props.spaceId, metadata.cryptoContextId);

    if (metadata.mode === "server") {
      pending?.fill(0);
      await enter(null);
    } else if (pending) {
      await enter(pending);
    }
  });
}

/**
 * Invalidate an opening after a protection change or deletion in another tab.
 *
 * @description
 * Ignore late replies once this opening ends. Content-only conflicts leave
 * an active editor intact so the user can review unsaved changes.
 */
async function validateRevision() {
  if (owner.signal.aborted || !protection.value) {
    return;
  }

  const { signal } = owner;
  const previous = protection.value;

  try {
    const latest = await currentApi.getProtection();
    signal.throwIfAborted();

    if (previous !== protection.value) {
      return;
    }

    const changed = latest.contentRevision !== previous.contentRevision;

    if (
      latest.wrappingRevision !== previous.wrappingRevision ||
      (!ui.unlocked && changed)
    ) {
      restart();
    } else if (changed && !draft.value && !dialog.value && !ui.busy) {
      await perform(() => refresh(latest));
    }
  } catch (error) {
    if (!signal.aborted && error instanceof Error && error.message === "404") {
      hide();
    }
  }
}

// Cover both the debounce delay and the worker without blocking typing.
watch(loading, (pending, _, onCleanup) => {
  if (pending) {
    onCleanup(
      containerLoading.start({
        blocking: false,
      }),
    );
  }
});

watch(
  [
    query,
    sort,
  ],
  ([text], [previous]) => {
    if (!ui.unlocked || draft.value) {
      return;
    }

    clearTimeout(debounce);
    resetView();
    cancelSearch();
    loading.value = true;
    const signal = owner.signal;
    const update = () => {
      if (signal.aborted || draft.value) {
        return;
      }

      applyFilter().catch((error) => {
        if (!signal.aborted) {
          report(error);
        }
      });
    };

    if (text && text !== previous) {
      debounce = setTimeout(update, SEARCH_DELAY_MS);
    } else {
      update();
    }
  },
);

/**
 * Add the open entry to the selection and return to the mobile table.
 *
 * @param id - Entry shown in the details dialog
 */
function selectMobileEntry(id: string) {
  if (
    blocked.value ||
    detailId.value !== id ||
    !(selection.isActive.value || selection.activate())
  ) {
    return;
  }

  selection.select(id);
  closeDetails();
}

function toggleSelection(id: string) {
  if (!(selection.isActive.value || selection.activate())) {
    return;
  }
  selection.toggle(id);

  if (selectedIds.value.length === 0) {
    selection.reset();
  }
}

/**
 * Keep selection scoped to visible rows and deletion scoped to the vault.
 *
 * @return Menu flags for the currently mounted table
 */
function getMenuState() {
  const ready = ui.unlocked && !blocked.value && !dialog.value;

  return {
    isSelecting: selection.isActive.value,
    areAllSelected:
      canUseSelection.value && selectedRows.value.length === rows.value.length,
    canDeleteAll: ready && Boolean(ui.summary?.count),
    canSelectAll: ready && rows.value.length > 0,
  };
}

/**
 * Select every search result or exit selection mode if all are selected.
 */
function toggleAll() {
  if (!ui.menu?.canSelectAll) {
    return;
  }

  if (ui.menu.areAllSelected) {
    selection.close();
  } else if (selection.isActive.value || selection.activate()) {
    selection.selectAll(rows.value.map((row) => row.id));
  }
}

/**
 * Freeze the requested IDs and versions before asking for confirmation.
 *
 * @param items - One entry, the current selection or the unfiltered snapshot
 * @param mode - Use the explicit vault-wide prompt for the delete-all action
 */
function askDelete(
  items: readonly PasswordEntryRow[],
  mode: "delete" | "deleteAll" = "delete",
) {
  if (items.length === 0 || blocked.value || dialog.value) {
    return;
  }

  closeDetails();
  selectionOpen.value = false;
  pendingEntries.value = items.map(identity);
  dialog.value = mode;
}

function deleteSelected() {
  if (canUseSelection.value) {
    askDelete(selectedRows.value);
  }
}

const identity = ({ id, version }: PasswordEntryRow) => ({
  id,
  version,
});

async function remove() {
  const { api, auth, signal } = session();
  await api.send("delete", {
    access: auth,
    entries: pendingEntries.value,
    operationId: crypto.randomUUID(),
  });
  signal.throwIfAborted();
  closeDialog();
  await refresh();
}

async function getRow(id: string, projection: "password" | "full") {
  const { api, auth } = session();
  const result = await api.send("page", {
    access: auth,
    projection,
    cursor: null,
    ids: [
      id,
    ],
    ascending: false,
  });
  const row = result.rows[0];

  if (!row?.password) {
    throw new Error("invalid");
  }

  return row;
}

async function togglePassword(row: PasswordEntryRow) {
  if (shown.value?.id === row.id) {
    shown.value = null;
    return;
  }

  const { signal } = session();
  const mobile = isMobile.value;
  const data = await getRow(row.id, "password");
  signal.throwIfAborted();

  if (mobile !== isMobile.value || (mobile && detailId.value !== row.id)) {
    return;
  }

  shown.value = {
    id: row.id,
    password: data.password ?? "",
  };
}

async function copy(row: PasswordEntryRow, field: keyof PasswordEntryFields) {
  const { signal } = session();
  const text =
    field === "password"
      ? ((await getRow(row.id, "password")).password ?? "")
      : (row[field] ?? "");
  signal.throwIfAborted();
  await navigator.clipboard.writeText(text).catch(() => {
    throw new Error("clipboard");
  });

  if (!signal.aborted) {
    toast.show({
      type: "success",
      description: t("copied"),
    });
  }
}

function add(atEnd = false) {
  if (blocked.value || full.value || !ui.unlocked || dialog.value) {
    return;
  }
  selection.reset();
  shown.value = null;
  appendDraft.value = atEnd;
  showDraft.value = false;
  draft.value = {
    id: "",
    version: 0,
    login: "",
    description: "",
    password: "",
  };
  const { signal } = owner;

  nextTick(() => {
    if (!signal.aborted) {
      editLogin.value?.focus();
    }
  });
}

/**
 * Load the selected entry and focus its editor.
 *
 * @description
 * Wait for the request to finish and Vue to enable the login input before
 * moving focus. A closed space must never regain focus from a late response.
 *
 * @param row - Entry selected from the row actions menu
 */
async function edit(row: PasswordEntryRow) {
  if (blocked.value || !ui.unlocked || dialog.value) {
    return;
  }

  menuId.value = null;
  const { signal } = owner;

  await perform(async () => {
    const data = await getRow(row.id, "full");
    signal.throwIfAborted();

    selection.reset();
    closeDetails();
    showDraft.value = false;
    draft.value = {
      id: row.id,
      version: data.version,
      login: data.login ?? "",
      password: data.password ?? "",
      description: data.description ?? "",
    };
  });

  await nextTick();

  if (!signal.aborted && draft.value?.id === row.id) {
    editLogin.value?.focus();
  }
}

function cancelEdit(event: KeyboardEvent) {
  if (
    event.key === "Escape" &&
    !dialog.value &&
    !ui.busy &&
    draft.value &&
    !event.defaultPrevented
  ) {
    draft.value = null;
  }
}

/**
 * Create or update the entry and keep the draft until the write succeeds.
 */
async function save() {
  const item = draft.value;

  if (!item?.password || item.description.length > MAX_PASSWORD_DESCRIPTION) {
    return;
  }

  const { api, auth, signal } = session();
  const body = {
    operationId: crypto.randomUUID(),
    access: auth,
    fields: {
      login: item.login,
      password: item.password,
      description: item.description,
    },
  };

  if (item.id) {
    await api.send("update", {
      ...body,
      entry: {
        id: item.id,
        version: item.version,
      },
    });
  } else {
    await api.send("create", body);
  }

  signal.throwIfAborted();
  draft.value = null;

  await refresh();
  await nextTick();

  if (!(item.id || signal.aborted)) {
    tutorial?.emit("passwords.created");
  }
}

/**
 * Capture one row or the current selection before opening the destination dialog.
 *
 * @param items - Rows to duplicate, copy or move together
 * @param action - Duplicate locally or request another space
 */
function requestTransfer(
  items: PasswordEntryRow[],
  action: "duplicate" | "move" | "copyTo",
) {
  if (items.length === 0 || blocked.value || dialog.value) {
    return;
  }

  closeDetails();
  selectionOpen.value = false;
  const entries = items.map(identity);

  if (action === "duplicate") {
    if (entries.length <= available.value) {
      perform(() => transfer(entries, false));
    }
    return;
  }

  failure.value = "";
  pendingEntries.value = entries;
  dialog.value = action;
  destination.value = destinations.value[0] ?? null;
}

watch(destination, async (value) => {
  currentPassword.value = "";
  masterError.value = null;
  target.value = null;

  if (!value) {
    return;
  }

  failure.value = "";

  try {
    const data = await currentApi.getProtection(value.id);

    if (value === destination.value) {
      target.value = data;
    }
  } catch (error) {
    if (value === destination.value) {
      report(error);
    }
  }
});

/**
 * Suspend the destination picker without retaining its password input.
 */
function createDestination() {
  currentPassword.value = "";
  masterError.value = null;
  failure.value = "";
  creatingDestination.value = true;
}

/**
 * Complete the pending transfer before the source table is unmounted.
 *
 * @param id - Newly created destination
 * @return Whether the new space can be opened
 */
async function transferToCreatedSpace(id: string) {
  const action = dialog.value;
  if (
    !creatingDestination.value ||
    (action !== "copyTo" && action !== "move") ||
    pendingEntries.value.length === 0
  ) {
    return false;
  }

  const { signal } = owner;
  let completed = false;
  await perform(async () => {
    await transfer(pendingEntries.value, action === "move", id);
    completed = true;
  });

  if (signal.aborted) {
    return false;
  }
  if (!completed) {
    destination.value =
      destinations.value.find((space) => space.id === id) ?? null;
    toast.show({
      type: "error",
      description: t("createdTransferFailed"),
    });
  }
  return completed;
}

/**
 * Copy or move the entire selection with one authorization per vault.
 *
 * @param entries - Source identities and expected versions
 * @param move - Remove originals only after all copies succeed
 * @param createdId - Use the creation handoff for a new destination
 */
async function transfer(
  entries: PasswordEntryIdentity[],
  move: boolean,
  createdId?: string,
) {
  const { api, auth, signal } = session();
  const id = createdId ?? destination.value?.id ?? props.spaceId;
  const metadata = createdId ? await api.getProtection(id) : target.value;
  signal.throwIfAborted();

  let targetKey: Uint8Array<ArrayBuffer> | null = null;
  if (metadata?.envelope) {
    if (createdId) {
      targetKey = life.take(id, metadata.cryptoContextId);
      if (!targetKey) {
        throw new Error("invalid");
      }
    } else {
      targetKey = await passwordCrypto.openKey(
        metadata.cryptoContextId,
        metadata.envelope,
        currentPassword.value,
        signal,
      );
    }
  }

  try {
    await api.send("transfer", {
      access: auth,
      entries,
      target: {
        id,
        access: metadata ? api.getAccess(metadata, targetKey) : auth,
      },
      move,
      operationId: crypto.randomUUID(),
    });
    signal.throwIfAborted();
    if (createdId) {
      // Restore the one-time handoff only for the successful first opening.
      if (targetKey && metadata) {
        life.prepare(createdId, metadata.cryptoContextId, targetKey);
        targetKey = null;
      }
      return;
    }
    closeDialog();
    await refresh();
  } finally {
    targetKey?.fill(0);
  }
}

/**
 * Replace the key envelope or switch protection modes.
 *
 * @description
 * Enabling a master password rotates the data key in a staged batch. Changing
 * or removing an existing password requires opening its envelope again. Notify
 * other tabs after the server confirms the change.
 */
async function changeProtection() {
  const metadata = protection.value;

  if (!metadata) {
    return;
  }

  const { api, auth, signal } = session();
  progress.value = 0;
  const dataKey = metadata.envelope
    ? await passwordCrypto.openKey(
        metadata.cryptoContextId,
        metadata.envelope,
        currentPassword.value,
        signal,
      )
    : passwordCrypto.getRandomBytes(32);
  try {
    const next = disableProtection.value
      ? null
      : await passwordCrypto.protectKey(
          metadata.cryptoContextId,
          dataKey,
          master.value,
          signal,
        );
    if (metadata.mode === "master") {
      await api.send("change", {
        access: api.getAccess(metadata, dataKey),
        operationId: crypto.randomUUID(),
        envelope: next?.envelope ?? null,
      });
    } else {
      await api.runBatch(
        auth,
        {
          kind: "rotate",
          protection: next,
          total: metadata.count,
        },
        passwordCrypto.encodeBase64(dataKey),
        null,
        (n) => {
          progress.value = n;
        },
      );
    }
    signal.throwIfAborted();
    channel?.postMessage({
      id: props.spaceId,
      revision: metadata.wrappingRevision + 1,
    });
    restart();
    await updateMetadata();
  } finally {
    dataKey.fill(0);
  }
}

async function confirm() {
  if (!canConfirm.value) {
    return;
  }

  if (dialog.value === "protection") {
    await changeProtection();
  } else if (pendingEntries.value.length > 0) {
    await transfer(pendingEntries.value, dialog.value === "move");
  }
}

function fileDone() {
  closeDialog();
  perform(refresh);
}

function hide() {
  lock();
  protection.value = null;
}

onBeforeRouteLeave(hide);
useEventListener("keydown", cancelEdit);
useEventListener("pagehide", hide);
useEventListener("pageshow", restore);
useEventListener("focus", validateRevision);

function restore(event: PageTransitionEvent) {
  if (event.persisted) {
    restart();
  }
}

let disconnect: () => void = () => undefined;
let unregister: () => void = () => undefined;

onMounted(() => {
  unregister = life.register(hide);
  disconnect = ui.connect((action) => {
    if (action === "lock") {
      if (ui.unlocked || (ui.busy && protection.value?.mode === "master")) {
        lock();
        owner = new AbortController();
        currentApi = createPasswordClient(request, props.spaceId, owner.signal);
      }
      nextTick(() => masterInput.value?.focus());
      return;
    }

    if (!ui.unlocked || ui.busy || dialog.value || draft.value) {
      return;
    }

    failure.value = "";

    if (action === "add") {
      add();
    } else if (action === "select") {
      if (ui.menu?.canSelectAll && !selection.isActive.value) {
        selection.activate();
      }
    } else if (action === "toggleAll") {
      toggleAll();
    } else if (action === "deleteAll") {
      askDelete(getAllRows(), "deleteAll");
    } else {
      dialog.value = action;
    }
  }, getMenuState);

  if ("BroadcastChannel" in globalThis) {
    channel = new BroadcastChannel("better.passwords.protection");
    channel.onmessage = ({ data }) => {
      if (
        !owner.signal.aborted &&
        data?.id === props.spaceId &&
        data.revision > Number(ui.summary?.wrappingRevision)
      ) {
        restart();
      }
    };
  }
  restart();
});

onBeforeUnmount(() => {
  unregister();
  disconnect();
  lock();
  ui.summary = null;
  channel?.close();
});
</script>

<style scoped>
.prompt,
.form {
  display: grid;
  gap: var(--s-5);
}

.vault {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  flex: 1;

  .contents,
  .unlockPanel {
    grid-area: 1 / 1;
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
    min-width: 0;
  }

  .contents {
    .toolbar {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, var(--s-18)));
      justify-content: space-between;
      gap: var(--s-4);

      @media (width < 48rem) {
        grid-template-columns: minmax(0, var(--s-18)) auto;
      }
    }

    .emptyAction {
      width: 100%;

      @media (width >= 48rem) {
        max-width: var(--s-18);
        margin: auto;
      }
    }

    .noResults {
      padding: var(--s-8);
      text-align: center;
    }

    &[inert] {
      pointer-events: none;
      user-select: none;
    }
  }

  .unlockPanel {
    /* Keep the prompt at the same height even for a long list of masks. */
    align-self: start;
    align-items: center;
    justify-content: center;
    min-height: var(--s-18);
    /* Paint after the blurred grid item but below the space switcher. */
    z-index: 0;

    .prompt {
      width: min(90%, 23rem);
      padding: var(--s-7);
      background: var(--surface-default);
      border-radius: var(--br-3);
      box-shadow: var(--shadow-1);
    }
  }
}

.cell {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-width: 0;

  &:not(.actions) > :first-child {
    min-width: 0;
    flex: 1;
  }

  .fieldValue {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .value {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: var(--s-2);
  }

  &.actions {
    @media (width < 48rem) {
      justify-self: end;
    }
  }
}

.tableFrame {
  background: var(--surface-default);
  border-radius: var(--br-3);
  border: var(--s-1) solid var(--password-table-border-color);
  overflow: clip;

  .contents[inert] & {
    filter: blur(var(--s-3));
    opacity: 0.55;
  }

  table,
  thead,
  tbody,
  tr {
    display: block;
    width: 100%;
    text-align: left;
  }

  th {
    text-align: left;
  }

  td,
  th {
    min-width: 0;
  }

  .header {
    background: var(--surface-page);
    color: var(--plt-neutral-surface-text-default);

    @media (width < 48rem) {
      display: none;
    }
  }

  .grid {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr) repeat(2, minmax(0, 1.25fr)) 6rem;
    border-bottom: var(--s-1) solid var(--password-table-border-color);
    box-sizing: border-box;

    @media (width >= 48rem) {
      & > * {
        display: flex;
        align-items: center;
        padding: var(--s-4);
      }

      & > * + * {
        border-inline-start: var(--s-1) solid var(--password-table-border-color);
      }

      & > .loginHeader {
        padding: 0;

        & > .loginSort {
          flex: 1;
          height: 100%;
          border-radius: 0;
          font-weight: inherit;
        }

        /* Keep the direction icon after the label in the button's flex row. */
        .loginLabel {
          order: -1;
        }
      }

      & > .selection,
      & > .actions {
        justify-content: center;
      }

      &.record {
        min-height: 3rem;

        & > * {
          padding-block: var(--s-3);
        }
      }

      &.editing > * {
        align-items: flex-start;
      }
    }

    @media (width < 48rem) {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: var(--s-5);
      align-items: center;
      min-height: 3rem;
      padding: var(--s-4);

      &:has(> .selection) {
        grid-template-columns: auto minmax(0, 1fr) auto;
      }
    }

    &.editing :deep(textarea) {
      field-sizing: content;
      /* The wrapper adds a border above and below the textarea. */
      min-height: calc(var(--s-13) - 2 * var(--s-1));
      resize: none;
      transition-property: color, background-color, border-color;
    }
  }

  tbody > .grid:last-child {
    border-bottom: 0;
  }

  .compactLogin {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: pre;
  }

  .maskIcon {
    justify-content: center;
    align-items: center;
    width: var(--s-13);
    height: var(--s-13);
    scale: 0.9;
  }
}

.entryFooter {
  flex-grow: 1;

  .mobileMenu {
    width: 100%;
  }
}

.mobileEntry {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-7);

  .cell {
    align-items: flex-start;
  }

  &.editing .cell {
    align-items: flex-end;
  }

  .fieldValue {
    gap: var(--s-3);
  }

  .value {
    padding: 0;
  }
}

.timestamps {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);

  padding: var(--s-3);
  color: var(--plt-neutral-text-default);
  overflow-wrap: break-word;
}

.form {
  border: 0;
  min-width: 0;
  padding: 0;
}

[role="alert"] {
  color: var(--status-error);
}
</style>
