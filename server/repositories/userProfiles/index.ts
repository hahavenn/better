import __getAvatar from "./__getAvatar.js";
import __getByUserId from "./__getByUserId.js";
import __knownAvatars from "./__knownAvatars.js";
import __updateByUserId from "./__updateByUserId.js";

const UserProfilesRepository = {
  getAvatar: __getAvatar,
  knownAvatars: __knownAvatars,
  getByUserId: __getByUserId,
  updateByUserId: __updateByUserId,
};
export default UserProfilesRepository;
