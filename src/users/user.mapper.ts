import { User } from './entities/user.entity';

export type PublicUser = Omit<User, 'password'>;

export function toPublicUser(user: User): PublicUser {
  // password is stripped from the API response
  const { password, ...publicUser } = user;
  void password;
  return publicUser;
}
