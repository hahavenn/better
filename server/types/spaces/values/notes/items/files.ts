import type { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";

export type DbNoteFileUpload = typeof noteFileUploadsTable.$inferSelect;
