/**
 * Internal application switches; ordinary page queries stay feature-owned.
 */
const INTERNAL_QUERY_PARAMETERS = {
  ERROR_REPORTS: {
    key: "__errorReports",
    values: {
      DISABLED: "0",
      ENABLED: "1",
    },
    description:
      "Enable or disable action collection and error reports for this tab session.",
  },
} as const;

export default INTERNAL_QUERY_PARAMETERS;
