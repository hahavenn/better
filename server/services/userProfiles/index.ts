import __cleanupAvatars from "./__cleanupAvatars.js";
import __getAvatar from "./__getAvatar.js";
import __getAvatarContent from "./__getAvatarContent.js";
import __getProfile from "./__getProfile.js";
import __saveProfile from "./__saveProfile.js";

const UserProfilesService = {
  getAvatar: __getAvatar,
  getAvatarContent: __getAvatarContent,
  cleanupAvatars: __cleanupAvatars,
  getProfile: __getProfile,
  saveProfile: __saveProfile,
};
export default UserProfilesService;
