import UserSchema from "./_";

const UserCredentialsSchema = UserSchema.pick({
  password: true,
  username: true,
});
export default UserCredentialsSchema;
