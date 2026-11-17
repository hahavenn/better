import __getByUserId from "./__getByUserId.js";
import __updateByUserId from "./__updateByUserId.js";

const UserProfilesRepository = {
  getByUserId: __getByUserId,
  updateByUserId: __updateByUserId,
};
export default UserProfilesRepository;
