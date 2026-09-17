export interface Role {
  readonly id: number;
  readonly name: string;
  readonly description?: string;
  readonly assignedUsers: number;
  readonly featureCount: number;
  readonly active: boolean;
  readonly createdAt?: string;
  readonly lastModifiedAt?: string;
}
