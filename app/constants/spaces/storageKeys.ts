/**
 * localStorage keys shared between spaces components
 *
 * @description
 * The spaces display order is stored per browser profile and never
 * expires; it is reconciled with the actual spaces list on every change
 */
export const SPACES_ORDER_STORAGE_KEY = "spaces-order";

/**
 * Pending tutorial offer created by the current tab's space creation flow
 */
export const SPACE_TUTORIAL_OFFER_STORAGE_KEY = "space-tutorial-offer";
