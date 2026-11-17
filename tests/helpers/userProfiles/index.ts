import __createBaseData from "./__createBaseData.js";
import __createInDb from "./__createInDb.js";
import __get from "./__get.js";
import __getByUserIdFromDb from "./__getByUserIdFromDb.js";
import __update from "./__update.js";

const UserProfilesHelper = {
  createBaseData: __createBaseData,
  createInDb: __createInDb,
  get: __get,
  getByUserIdFromDb: __getByUserIdFromDb,
  update: __update,
};
export default UserProfilesHelper;
