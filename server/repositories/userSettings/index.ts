import __getByUserId from "./__getByUserId.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __updateByUserId from "./__updateByUserId.js";

const UserSettingsRepository = {
  getByUserId: __getByUserId,
  runCreateTransaction: __runCreateTransaction,
  updateByUserId: __updateByUserId,
};
export default UserSettingsRepository;
