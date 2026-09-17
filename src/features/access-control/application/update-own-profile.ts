import type { PersonalProfileFields } from "../domain/own-profile";
import type {
  OwnProfileGateway,
  PrincipalProfileSyncPort,
  UpdateOwnProfileCommand,
} from "./own-profile.gateway";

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
  gateway: OwnProfileGateway,
  principalSync: PrincipalProfileSyncPort,
  command: UpdateOwnProfileCommand
) {
  const updatedProfile = await gateway.updateOwnProfile(command);
  principalSync.syncPersonalProfile(personalFieldsOf(updatedProfile, command));
  return updatedProfile;
}
