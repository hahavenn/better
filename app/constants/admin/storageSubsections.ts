/**
 * Stable storage anchors and their shared navigation and heading labels.
 *
 * @description
 * Both the administration sidebar and storage content use these definitions so
 * subsection links remain valid across locale changes and component mounts.
 */
const STORAGE_SUBSECTIONS = {
  uploads: {
    id: "storage-uploads",
    titleKey: "admin.subsections.storage.uploads",
  },
  disk: {
    id: "storage-disk-space",
    titleKey: "admin.subsections.storage.disk",
  },
} as const;

export default STORAGE_SUBSECTIONS;
