import __collect from "./__collect.js";
import __getSummary from "./__getSummary.js";
import __resolve from "./__resolve.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __session from "./__session.js";

const PasswordsRepository = {
  collect: __collect,
  getSummary: __getSummary,
  resolve: __resolve,
  runCreateTransaction: __runCreateTransaction,
  transaction: __session,
};

export default PasswordsRepository;
