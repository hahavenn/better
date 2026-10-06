import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

export type BetterActionLogger = {
  add: (target: string) => void;
  disable: () => void;
  enable: () => void;
  getActions: () => ActionLogEntry[];
  isEnabled: () => boolean;
};

declare global {
  var betterActionLogger: BetterActionLogger;
}
