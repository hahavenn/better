import __collectExpiredOperations from "./__collectExpiredOperations.js";
import __createTransaction from "./__createTransaction.js";
import __execute from "./__execute.js";
import __getProtection from "./__getProtection.js";
import __resolveCreation from "./__resolveCreation.js";

const PasswordsService = {
  collectExpiredOperations: __collectExpiredOperations,
  createTransaction: __createTransaction,
  execute: __execute,
  getProtection: __getProtection,
  resolveCreation: __resolveCreation,
};

export default PasswordsService;
