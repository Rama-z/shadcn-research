import type { OwnProfile, PersonalProfileFields } from "../own-profile";

export type UpdateOwnProfileCommand = PersonalProfileFields;

export interface OwnProfileRepository {
  getOwnProfile(): Promise<OwnProfile>;
  updateOwnProfile(command: UpdateOwnProfileCommand): Promise<OwnProfile>;
}
