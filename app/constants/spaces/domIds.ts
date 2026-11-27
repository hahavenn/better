/**
 * DOM element ids shared between space components
 *
 * @description
 * The tab panel id is referenced by `aria-controls` of every tab in
 * `SpacesTabList.vue` and rendered by `ActiveSpace.vue`; tab ids
 * are referenced by the panel's `aria-labelledby`
 */
export const SPACE_PANEL_ID = "space-panel";
export const ADD_NOTE_CONTROL_ID = "add-note-control";
export const ADD_NOTE_END_CONTROL_ID = "add-note-end-control";

/**
 * Builds the DOM id of a space tab
 *
 * @param spaceId - Id of the space whose tab id to build
 *
 * @return DOM id of the space tab, referenced by the panel's `aria-labelledby`
 */
export const spaceTabId = (spaceId: string) => `space-tab-${spaceId}`;
