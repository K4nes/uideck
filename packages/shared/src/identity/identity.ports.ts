import type {
  UserId,
  UserProfile,
  UsernameHandle,
} from "./identity.schema";

export interface CreateProfileParams {
  id: UserId;
  username: UsernameHandle;
}

export interface ProfileRepository {
  findById(id: UserId): Promise<UserProfile | null>;
  findByUsername(username: UsernameHandle): Promise<UserProfile | null>;
  create(params: CreateProfileParams): Promise<UserProfile>;
  updateUsername(id: UserId, username: UsernameHandle): Promise<UserProfile>;
}

export interface AuthSessionPort {
  getCurrentUserId(): Promise<UserId | null>;
  requireCurrentUserId(): Promise<UserId>;
}
