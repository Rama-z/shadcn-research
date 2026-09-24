import type { PersonalProfileFields } from "../domain/own-profile";
import type {
  OwnProfileRepository,
  UpdateOwnProfileCommand,
} from "../domain/repositories/own-profile.repository";

export interface PrincipalProfileSyncPort {
  syncPersonalProfile(fields: PersonalProfileFields): void;
}

const personalFieldsOf = (
  profile: Omit<PersonalProfileFields, "fullName"> & { readonly fullName?: string },
  fallback: PersonalProfileFields
): PersonalProfileFields => ({
  fullName: profile.fullName ?? fallback.fullName,
  email: profile.email,
  phone: profile.phone,
  organization: profile.organization,
  department: profile.department,
  position: profile.position,
  pictureUrl: profile.pictureUrl,
});

export async function updateOwnProfile(
  repository: OwnProfileRepository,
  principalSync: PrincipalProfileSyncPort,
  command: UpdateOwnProfileCommand
) {
  const updatedProfile = await repository.updateOwnProfile(command);
  principalSync.syncPersonalProfile(personalFieldsOf(updatedProfile, command));
  return updatedProfile;
}
