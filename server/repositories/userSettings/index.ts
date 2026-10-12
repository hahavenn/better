import __getByUserId from "./__getByUserId.js";
import __runCreateTransaction from "./__runCreateTransaction.js";
import __runDeleteByUserIdTransaction from "./__runDeleteByUserIdTransaction.js";
import __updateByUserId from "./__updateByUserId.js";

const UserSettingsRepository = {
  getByUserId: __getByUserId,
  runCreateTransaction: __runCreateTransaction,
  runDeleteByUserIdTransaction: __runDeleteByUserIdTransaction,
  updateByUserId: __updateByUserId,
};
export default UserSettingsRepository;
