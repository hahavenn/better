import __create from "./__create.js";
import __deleteAccount from "./__deleteAccount.js";
import __getById from "./__getById.js";
import __getByUsername from "./__getByUsername.js";
import __updateCredentials from "./__updateCredentials.js";

const UsersRepository = {
  create: __create,
  deleteAccount: __deleteAccount,
  getById: __getById,
  getByUsername: __getByUsername,
  updateCredentials: __updateCredentials,
};
export default UsersRepository;
