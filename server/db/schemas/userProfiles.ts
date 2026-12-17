import { sql } from "drizzle-orm";
import {
  check,
  date,
  jsonb,
  pgTable,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import type {
  ProfileEntry,
  UserAvatar,
  UserProfile,
} from "../../../shared/types/profile.js";

import { MAX_PROFILE_FULLNAME_LENGTH } from "../../../shared/constants/profile.js";

import timestamp from "../customTypes/timestamp.js";
import { usersTable } from "./users.js";

/**
 * Private profile belonging to one authenticated account.
 *
 * @description
 * Biography and personal data are saved together, separate from credentials and
 * application preferences. The row is created on the first profile save;
 * accounts without a row receive empty defaults from the service. Deleting the
 * owner cascades to this row.
 */
export const userProfilesTable = pgTable(
  "user_profiles",
  {
    /**
     * Optional plain-text biography.
     *
     * @description
     * Null means no biography. Application validation trims surrounding
     * whitespace and limits the text length; formatting markup is not rendered.
     */
    about: text(),
    /**
     * Current privately stored, prepared avatar version.
     *
     * @description
     * Null means no photo. The profile owns this metadata and inherits account
     * deletion through userId. Bytes are reconciled by live version IDs after
     * replacement, removal or account deletion. Dimensions are square, bounded
     * and validated by the application before publication.
     */
    avatar: jsonb().$type<UserAvatar>(),
    /**
     * Optional calendar date of birth.
     *
     * @description
     * Stored as a PostgreSQL date and represented as YYYY-MM-DD, without a time
     * or timezone. Null means unspecified; locale affects display only.
     */
    birthDate: date({
      mode: "string",
    }),
    /**
     * Ordered personal email entries with optional user-defined labels.
     *
     * @description
     * Defaults to an empty list. Application validation bounds the list and
     * label length; values accept arbitrary nonempty strings. Application
     * normalization discards entries with empty or whitespace-only values.
     * These entries are unverified and do not affect authentication or recovery.
     */
    emails: jsonb().$type<ProfileEntry[]>().default([]).notNull(),
    /**
     * Optional full name without country-specific name-part assumptions.
     *
     * @description
     * Null means unspecified. The account username identifies the user in the
     * interface; this field is private personal information only.
     */
    fullname: varchar({
      length: MAX_PROFILE_FULLNAME_LENGTH,
    }),
    /**
     * Optional personal gender selection.
     *
     * @description
     * Null means unspecified. The database check restricts non-null values to
     * male or female, matching the three choices exposed by the interface.
     */
    gender: text().$type<UserProfile["gender"]>(),
    /**
     * Ordered personal links with optional user-defined labels.
     *
     * @description
     * Defaults to an empty list. Application validation bounds the list and
     * label length; values accept arbitrary nonempty strings without requiring
     * a URL or a particular protocol. Application normalization discards entries
     * with empty or whitespace-only values.
     */
    links: jsonb().$type<ProfileEntry[]>().default([]).notNull(),
    /**
     * Ordered personal phone entries with optional user-defined labels.
     *
     * @description
     * Defaults to an empty list. Application validation bounds the list and
     * label length; values accept arbitrary nonempty strings. Application
     * normalization discards entries with empty or whitespace-only values.
     * These entries are unverified and are not sign-in methods.
     */
    phones: jsonb().$type<ProfileEntry[]>().default([]).notNull(),

    /**
     * Account owner and unique identity of this one-to-one profile row.
     *
     * @description
     * The primary key permits at most one row per user. ON DELETE CASCADE
     * removes the private profile when its account is deleted.
     */
    userId: uuid()
      .primaryKey()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Time of the first saved profile.
     *
     * @description
     * Uses the shared millisecond-precision UTC ISO timestamp representation;
     * this is profile-row creation time, not account registration time.
     */
    createdAt: timestamp().notNull(),
    /**
     * Time of the most recent successful profile save.
     *
     * @description
     * Uses the shared millisecond-precision UTC ISO timestamp representation
     * and initially equals createdAt.
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    check(
      "user_profiles_gender",
      sql`${table.gender} is null or ${table.gender} in ('male', 'female')`,
    ),
  ],
);
