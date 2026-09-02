import UserSchema from "./_";

const UserCredentialsSchema = UserSchema.pick({
  username: true,
  password: true,
});
export default UserCredentialsSchema;
