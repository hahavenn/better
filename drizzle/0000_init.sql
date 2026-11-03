CREATE TABLE "error_reports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"description" varchar(4000) NOT NULL,
	"route" text NOT NULL,
	"value" text NOT NULL,
	"devicePixelRatio" double precision NOT NULL,
	"screenHeight" integer NOT NULL,
	"screenWidth" integer NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "noteItems" (
	"id" uuid PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"value" text NOT NULL,
	"complete" boolean NOT NULL,
	"noteId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(60),
	"canBeComplete" boolean NOT NULL,
	"spaceId" uuid NOT NULL,
	"afterId" uuid,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL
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
	"userId" uuid NOT NULL,
	"createdAt" timestamp(3) with time zone NOT NULL,
	"updatedAt" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"userId" uuid PRIMARY KEY NOT NULL,
	"acknowledgedSpaceTutorials" text[] DEFAULT '{}'::text[] NOT NULL,
	"animationsDisabled" boolean DEFAULT false NOT NULL,
	"infoToastsEnabled" boolean DEFAULT true NOT NULL,
	"successToastsEnabled" boolean DEFAULT true NOT NULL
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
ALTER TABLE "noteItems" ADD CONSTRAINT "noteItems_noteId_notes_id_fk" FOREIGN KEY ("noteId") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_afterId_notes_id_fk" FOREIGN KEY ("afterId") REFERENCES "public"."notes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_base_settings" ADD CONSTRAINT "space_base_settings_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_notes_settings" ADD CONSTRAINT "space_notes_settings_spaceId_spaces_id_fk" FOREIGN KEY ("spaceId") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "userId" ON "spaces" USING btree ("userId");