/**
 * Visual type of a toast
 */
export type ToastType = "success" | "info" | "warning" | "error";

/**
 * A single toast notification
 */
export type Toast = {
  /**
   * Unique toast id, used to key it in the queue and to dismiss it
   */
  id: string;

  /**
   * Toast text
   */
  description: string;
  /**
   * Toast title, hidden when `null`
   */
  title: string | null;
  /**
   * Visual type: defines the background, the icon and the ARIA role
   */
  type: ToastType;

  /**
   * Auto-dismiss delay in milliseconds
   */
  duration: number;
};

/**
 * Data to create a toast with
 *
 * @description
 * The store generates the id, normalizes a missing title to `null` and falls
 * back to the default duration, so only the content is required here
 */
export type ToastData = Omit<Toast, "id" | "title" | "duration"> &
  Partial<Pick<Toast, "title" | "duration">>;
