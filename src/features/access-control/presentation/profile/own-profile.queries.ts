import { createOwnProfileQueries } from "../../application/queries/own-profile.queries";
import { ownProfileRepository } from "../../composition";

export { ownProfileKeys } from "../../application/queries/own-profile.queries";

export const { useOwnProfile } = createOwnProfileQueries(ownProfileRepository);
