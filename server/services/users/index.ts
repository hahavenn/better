import __assignAdminGroup from "./__assignAdminGroup.js";
import __buildAuthenticatedUserEntity from "./__buildAuthenticatedUserEntity.js";
import __createUser from "./__createUser.js";
import __deleteAccount from "./__deleteAccount.js";
import __getAuthFields from "./__getAuthFields.js";
import __getSessionFields from "./__getSessionFields.js";
import __updatePassword from "./__updatePassword.js";
import __updateUsername from "./__updateUsername.js";
import __verifyCurrentPassword from "./__verifyCurrentPassword.js";
import __verifyUserPassword from "./__verifyUserPassword.js";

const UsersService = {
  assignAdminGroup: __assignAdminGroup,
  buildAuthenticatedUserEntity: __buildAuthenticatedUserEntity,
  createUser: __createUser,
  deleteAccount: __deleteAccount,
  getAuthFields: __getAuthFields,
  getSessionFields: __getSessionFields,
  updatePassword: __updatePassword,
  updateUsername: __updateUsername,
  verifyCurrentPassword: __verifyCurrentPassword,
  verifyUserPassword: __verifyUserPassword,
};
export default UsersService;
