import __credentials from "./__credentials.js";
import __settingsUpdate from "./__settingsUpdate.js";
import __updatePassword from "./__updatePassword.js";
import __updateUsername from "./__updateUsername.js";
import __verifyPassword from "./__verifyPassword.js";

const UsersValidator = {
  credentials: __credentials,
  settingsUpdate: __settingsUpdate,
  updatePassword: __updatePassword,
  updateUsername: __updateUsername,
  verifyPassword: __verifyPassword,
};
export default UsersValidator;
