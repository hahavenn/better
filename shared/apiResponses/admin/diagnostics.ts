import type { AdminInput, LogCategory } from "~~/shared/types/admin.js";
import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

/**
 * Feedback shown in the administrator inbox before loading private diagnostics.
 */
export type ReportSummary = {
  /**
   * Server-generated UUID used for detail, update and deletion requests.
   */
  id: string;

  /**
   * Full submitted text, even when the inbox displays a shorter excerpt.
   */
  description: string;
  /**
   * Feedback category. The server treats legacy submissions as errors.
   */
  type: NonNullable<AdminInput<"reports">["type"]>;

  /**
   * Current workflow state, sent back as the expected state on update.
   */
  status: AdminInput<"change">["status"];

  /**
   * Server receipt time in UTC with millisecond precision.
   */
  createdAt: string;
};

/**
 * Private diagnostic context for a single anonymous report or suggestion.
 *
 * @description
 * The browser supplies the route, actions and display measurements at
 * submission time. Attachment bytes require a separately authorized request.
 */
export type ReportDetails = ReportSummary & {
  /**
   * Sanitized application path at submission time.
   */
  route: string;
  /**
   * Recorded actions in submission order, possibly empty.
   */
  actions: ActionLogEntry[];
  /**
   * Ratio of physical pixels to CSS pixels reported by the browser.
   */
  devicePixelRatio: number;
  /**
   * Screen height in CSS pixels.
   */
  screenHeight: number;
  /**
   * Screen width in CSS pixels.
   */
  screenWidth: number;
  /**
   * Metadata for committed originals, empty for text-only feedback.
   */
  attachments: {
    /**
     * Original UUID that must be paired with the parent report UUID.
     */
    id: string;

    /**
     * Client-supplied media type subject to the inline preview policy.
     */
    mime: string;
    /**
     * Original display name. Storage paths use generated identifiers.
     */
    name: string;
    /**
     * Committed byte count checked when opening the original.
     */
    size: number;
  }[];
};

/**
 * One page of feedback matching the selected type and status filters.
 */
export type ReportsResponse = {
  /**
   * Newest submissions first, with descending UUIDs breaking time ties.
   */
  items: ReportSummary[];
  /**
   * Whether another matching submission exists beyond this page.
   */
  hasMore: boolean;
};

/**
 * One regular file, identified by its category and basename together.
 */
export type LogFile = {
  /**
   * Server-owned directory containing the file.
   */
  category: LogCategory;
  /**
   * UTC day followed by an optional rotation number and the log extension.
   */
  name: string;
  /**
   * Inventory size in bytes.
   */
  size: number;

  /**
   * Filesystem modification time in UTC with millisecond precision.
   */
  modifiedAt: string;
};

/**
 * Metadata only. Opening the inventory never reads log contents.
 */
export type LogsResponse = {
  /**
   * Files from all categories ordered by descending modification time.
   */
  files: LogFile[];
};

/**
 * All entries in the selected file at the time it was opened.
 */
export type LogEntriesResponse = {
  /**
   * Records in reverse file order, newest writes first.
   */
  items: {
    /**
     * UTC timestamp with milliseconds, or null for an invalid or missing time.
     */
    time: string | null;
    /**
     * Short summary derived from the logged value, message or raw line.
     */
    message: string;
    /**
     * Complete formatted JSON or the original line.
     */
    details: string;
  }[];
};

/**
 * A direct dependency captured when Nuxt reads the project configuration.
 */
type Dependency = {
  /**
   * Package identifier, including its scope when present.
   */
  name: string;
  /**
   * Version specification declared in the root package manifest.
   */
  range: string;
  /**
   * Installed package version, or null if unavailable during the build.
   */
  installed: string | null;
};

/**
 * Build information and live runtime versions available to administrators.
 */
export type ProjectResponse = {
  /**
   * Better version from the root package manifest.
   */
  version: string;
  /**
   * Node.js version of the process handling the request.
   */
  node: string;
  /**
   * Version reported by the connected PostgreSQL server.
   */
  postgres: string;
  /**
   * Direct runtime dependencies captured at build time.
   */
  dependencies: Dependency[];
  /**
   * Direct development dependencies, including those omitted at deployment.
   */
  devDependencies: Dependency[];
};

/**
 * Per-file outcomes of a password-confirmed log cleanup.
 *
 * @description
 * Both counts can be positive. Successful removals remain in effect if
 * another file fails. Both counts are zero when no file matched.
 */
export type ClearLogsResponse = {
  /**
   * Number of files successfully removed.
   */
  removed: number;
  /**
   * Number of selected files the server could not remove.
   */
  failed: number;
};

/**
 * Result after deleting feedback and its attachment metadata.
 */
export type DeleteReportResponse = {
  /**
   * True when immediate removal of private originals failed. Periodic
   * reconciliation retries cleanup after the database deletion has committed.
   */
  cleanupPending: boolean;
};

/**
 * Persisted state returned after the expected previous status matched.
 *
 * @description
 * A conflict requires refreshing the inbox before another update.
 */
export type ChangeReportResponse = Pick<ReportSummary, "status">;
