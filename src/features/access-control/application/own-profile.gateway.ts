import type { OwnProfile, PersonalProfileFields } from "../domain/own-profile";

export type UpdateOwnProfileCommand = PersonalProfileFields;

export interface OwnProfileGateway {
  getOwnProfile(): Promise<OwnProfile>;
  updateOwnProfile(command: UpdateOwnProfileCommand): Promise<OwnProfile>;
}

export interface PrincipalProfileSyncPort {
  syncPersonalProfile(fields: PersonalProfileFields): void;
}
