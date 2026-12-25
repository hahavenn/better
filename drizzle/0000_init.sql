CREATE TABLE "error_report_attachments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"name" text NOT NULL,
	"size" bigint NOT NULL,
	"reportId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "error_report_attachments_size_nonnegative" CHECK ("error_report_attachments"."size" >= 0)
);
--> statement-breakpoint
CREATE TABLE "error_report_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"enabled" boolean NOT NULL,
	CONSTRAINT "error_report_settings_singleton" CHECK ("error_report_settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "error_reports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"description" varchar(4000) NOT NULL,
	"route" text NOT NULL,
	"type" text DEFAULT 'error' NOT NULL,
	"value" text NOT NULL,
	"devicePixelRatio" double precision NOT NULL,
	"screenHeight" integer NOT NULL,
	"screenWidth" integer NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fileUploads" (
	"id" uuid PRIMARY KEY NOT NULL,
	"consumer" text,
	"fingerprint" text,
	"mime" text NOT NULL,
	"name" text NOT NULL,
	"size" bigint NOT NULL,
	"fileId" uuid,
	"userId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "file_uploads_size_nonnegative" CHECK ("fileUploads"."size" >= 0)
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY NOT NULL,
	"fingerprint" text NOT NULL,
	"mime" text NOT NULL,
	"name" text NOT NULL,
	"size" bigint NOT NULL,
	"userId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "files_size_nonnegative" CHECK ("files"."size" >= 0)
);
--> statement-breakpoint
CREATE TABLE "groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "noteFileUploads" (
	"uploadId" uuid PRIMARY KEY NOT NULL,
	"expectedFileId" uuid,
	"itemId" uuid,
	"noteId" uuid NOT NULL,
	"replaceItemId" uuid,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "note_file_uploads_replacement_check" CHECK (("noteFileUploads"."expectedFileId" is null) = ("noteFileUploads"."replaceItemId" is null))
);
--> statement-breakpoint
CREATE TABLE "noteItems" (
	"id" uuid PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"value" text NOT NULL,
	"complete" boolean NOT NULL,
	"fileId" uuid,
	"noteId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "note_items_content_matches_type" CHECK (("noteItems"."type" = 'text' and "noteItems"."fileId" is null) or ("noteItems"."type" in ('image', 'video', 'audio', 'pdf', 'file') and "noteItems"."fileId" is not null))
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(60),
	"canBeComplete" boolean NOT NULL,
	"palette" text,
	"spaceId" uuid NOT NULL,
	"afterId" uuid,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_entries" (
	"id" uuid NOT NULL,
	"ciphertext" text NOT NULL,
	"iv" text NOT NULL,
	"generation" integer NOT NULL,
	"version" integer NOT NULL,
	"spaceId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "password_entries_spaceId_id_pk" PRIMARY KEY("spaceId","id")
);
--> statement-breakpoint
CREATE TABLE "password_operations" (
	"operationId" uuid NOT NULL,
	"kind" text NOT NULL,
	"protection" jsonb,
	"resultId" uuid,
	"contentRevision" integer NOT NULL,
	"offset" integer DEFAULT 0 NOT NULL,
	"state" text NOT NULL,
	"total" integer NOT NULL,
	"wrappingRevision" integer NOT NULL,
	"spaceId" uuid NOT NULL,
	"targetSpaceId" uuid,
	"expiresAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "password_operations_spaceId_operationId_pk" PRIMARY KEY("spaceId","operationId")
);
--> statement-breakpoint
CREATE TABLE "password_pending_entries" (
	"id" uuid NOT NULL,
	"ciphertext" text NOT NULL,
	"iv" text NOT NULL,
	"generation" integer NOT NULL,
	"position" integer NOT NULL,
	"version" integer NOT NULL,
	"operationId" uuid NOT NULL,
	"spaceId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "password_pending_entries_spaceId_operationId_id_pk" PRIMARY KEY("spaceId","operationId","id"),
	CONSTRAINT "password_pending_position" UNIQUE("spaceId","operationId","position")
);
--> statement-breakpoint
CREATE TABLE "password_vaults" (
	"cryptoContextId" uuid NOT NULL,
	"clientEnvelope" jsonb,
	"fingerprint" text NOT NULL,
	"serverEnvelope" jsonb,
	"contentRevision" integer DEFAULT 1 NOT NULL,
	"generation" integer DEFAULT 1 NOT NULL,
	"mode" text NOT NULL,
	"wrappingRevision" integer DEFAULT 1 NOT NULL,
	"spaceId" uuid PRIMARY KEY NOT NULL,
	CONSTRAINT "password_vaults_cryptoContextId_unique" UNIQUE("cryptoContextId"),
	CONSTRAINT "password_mode_envelope" CHECK (("password_vaults"."mode"='master' AND "password_vaults"."clientEnvelope" IS NOT NULL AND "password_vaults"."serverEnvelope" IS NULL) OR ("password_vaults"."mode"='server' AND "password_vaults"."serverEnvelope" IS NOT NULL AND "password_vaults"."clientEnvelope" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "space_base_settings" (
	"spaceId" uuid PRIMARY KEY NOT NULL,
	"deleteRequiresPassword" boolean DEFAULT false NOT NULL,
	"pinned" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "space_notes_settings" (
	"spaceId" uuid PRIMARY KEY NOT NULL,
	"defaultExpanded" boolean NOT NULL,
	"deleteNoteItemsWithoutConfirm" boolean NOT NULL,
	"deleteNotesWithoutConfirm" boolean NOT NULL,
	"progressBar" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spaces" (
	"id" uuid PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"name" varchar(100),
	"description" varchar(200),
	"archivedAt" timestamp(3) with time zone,
	"userId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "storageSettings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"maxFileBytes" bigint NOT NULL,
	"maxStorageBytes" bigint NOT NULL,
	"reserveBytes" bigint NOT NULL,
	"revision" bigint NOT NULL,
	CONSTRAINT "storage_settings_singleton" CHECK ("storageSettings"."id" = 1),
	CONSTRAINT "storage_settings_file_positive" CHECK ("storageSettings"."maxFileBytes" > 0 AND "storageSettings"."maxFileBytes" <= "storageSettings"."maxStorageBytes"),
	CONSTRAINT "storage_settings_quota_positive" CHECK ("storageSettings"."maxStorageBytes" > 0),
	CONSTRAINT "storage_settings_reserve_nonnegative" CHECK ("storageSettings"."reserveBytes" >= 0),
	CONSTRAINT "storage_settings_revision_positive" CHECK ("storageSettings"."revision" > 0)
);
--> statement-breakpoint
CREATE TABLE "user_groups" (
	"groupId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	CONSTRAINT "user_groups_userId_groupId_pk" PRIMARY KEY("userId","groupId")
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"about" text,
	"avatar" jsonb,
	"birthDate" date,
	"emails" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"fullname" varchar(200),
	"gender" text,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"phones" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"userId" uuid PRIMARY KEY NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "user_profiles_gender" CHECK ("user_profiles"."gender" is null or "user_profiles"."gender" in ('male', 'female'))
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"userId" uuid PRIMARY KEY NOT NULL,
	"acknowledgedSpaceCreationTutorial" boolean DEFAULT false NOT NULL,
	"acknowledgedSpaceTutorials" text[] DEFAULT '{}'::text[] NOT NULL,
	"animationsDisabled" boolean DEFAULT false NOT NULL,
	"dateFormat" text DEFAULT 'locale' NOT NULL,
	"infoToastsEnabled" boolean DEFAULT true NOT NULL,
	"relativeDatesEnabled" boolean DEFAULT true NOT NULL,
	"successToastsEnabled" boolean DEFAULT true NOT NULL,
	"themePalette" text DEFAULT 'neutral' NOT NULL,
	"timeFormat" text DEFAULT 'locale' NOT NULL,
	"timeSecondsEnabled" boolean DEFAULT false NOT NULL,
	"timeZone" text,
	"uploadsAutoExpandEnabled" boolean DEFAULT true NOT NULL,
	"weekStartsOn" text DEFAULT 'locale' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"username" varchar(40) NOT NULL,
	"password" text NOT NULL,
	"sessionVersion" integer DEFAULT 1 NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "error_report_attachments" ADD CONSTRAINT "error_report_attachments_reportId_error_reports_id_fk" FOREIGN KEY ("reportId") REFERENCES "public"."error_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fileUploads" ADD CONSTRAINT "fileUploads_fileId_files_id_fk" FOREIGN KEY ("fileId") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fileUploads" ADD CONSTRAINT "fileUploads_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteFileUploads" ADD CONSTRAINT "noteFileUploads_uploadId_fileUploads_id_fk" FOREIGN KEY ("uploadId") REFERENCES "public"."fileUploads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteFileUploads" ADD CONSTRAINT "noteFileUploads_itemId_noteItems_id_fk" FOREIGN KEY ("itemId") REFERENCES "public"."noteItems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteFileUploads" ADD CONSTRAINT "noteFileUploads_noteId_notes_id_fk" FOREIGN KEY ("noteId") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteFileUploads" ADD CONSTRAINT "noteFileUploads_replaceItemId_noteItems_id_fk" FOREIGN KEY ("replaceItemId") REFERENCES "public"."noteItems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteItems" ADD CONSTRAINT "noteItems_fileId_files_id_fk" FOREIGN KEY ("fileId") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "noteItems" ADD CONSTRAINT "noteItems_noteId_notes_id_fk" FOREIGN KEY ("noteId") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_afterId_notes_id_fk" FOREIGN KEY ("afterId") REFERENCES "public"."notes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_entries" ADD CONSTRAINT "password_entries_spaceId_password_vaults_spaceId_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."password_vaults"("spaceId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_operations" ADD CONSTRAINT "password_operations_spaceId_password_vaults_spaceId_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."password_vaults"("spaceId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_operations" ADD CONSTRAINT "password_operations_targetSpaceId_password_vaults_spaceId_fk" FOREIGN KEY ("targetSpaceId") REFERENCES "public"."password_vaults"("spaceId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_pending_entries" ADD CONSTRAINT "password_pending_entries_spaceId_operationId_password_operations_spaceId_operationId_fk" FOREIGN KEY ("spaceId","operationId") REFERENCES "public"."password_operations"("spaceId","operationId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_vaults" ADD CONSTRAINT "password_vaults_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_base_settings" ADD CONSTRAINT "space_base_settings_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_notes_settings" ADD CONSTRAINT "space_notes_settings_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_groups" ADD CONSTRAINT "user_groups_groupId_groups_id_fk" FOREIGN KEY ("groupId") REFERENCES "public"."groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_groups" ADD CONSTRAINT "user_groups_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "error_report_attachments_report_idx" ON "error_report_attachments" USING btree ("reportId");--> statement-breakpoint
CREATE INDEX "error_reports_created_idx" ON "error_reports" USING btree ("createdAt","id");--> statement-breakpoint
CREATE INDEX "file_uploads_owner_idx" ON "fileUploads" USING btree ("userId","fileId");--> statement-breakpoint
CREATE INDEX "file_uploads_consumer_idx" ON "fileUploads" USING btree ("consumer");--> statement-breakpoint
CREATE INDEX "file_uploads_file_idx" ON "fileUploads" USING btree ("fileId");--> statement-breakpoint
CREATE INDEX "file_uploads_activity_idx" ON "fileUploads" USING btree ("updatedAt");--> statement-breakpoint
CREATE INDEX "files_user_idx" ON "files" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "note_file_uploads_note_idx" ON "noteFileUploads" USING btree ("noteId");--> statement-breakpoint
CREATE INDEX "note_file_uploads_item_idx" ON "noteFileUploads" USING btree ("itemId");--> statement-breakpoint
CREATE INDEX "note_file_uploads_replace_item_idx" ON "noteFileUploads" USING btree ("replaceItemId");--> statement-breakpoint
CREATE UNIQUE INDEX "note_file_uploads_replacement_idx" ON "noteFileUploads" USING btree ("replaceItemId") WHERE "noteFileUploads"."itemId" is null and "noteFileUploads"."replaceItemId" is not null;--> statement-breakpoint
CREATE INDEX "note_items_file_idx" ON "noteItems" USING btree ("fileId");--> statement-breakpoint
CREATE INDEX "password_entry_page" ON "password_entries" USING btree ("spaceId","generation","updatedAt","id");--> statement-breakpoint
CREATE INDEX "password_operation_expiry" ON "password_operations" USING btree ("expiresAt");--> statement-breakpoint
CREATE INDEX "userId" ON "spaces" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "user_groups_groupId_idx" ON "user_groups" USING btree ("groupId");
--> statement-breakpoint
INSERT INTO "groups" ("id", "name") VALUES ('bcb6aa0e-a974-40ca-bfbc-c363830c27ba', 'Administrators');
