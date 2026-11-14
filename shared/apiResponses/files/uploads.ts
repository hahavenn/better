import type { FileUpload } from "~~/shared/types/files.js";

export type FileUploadsResponse = FileUpload[];
export type FileUploadFinishedResponse = {
  fileId: string;
};
