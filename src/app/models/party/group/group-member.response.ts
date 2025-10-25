export interface GroupMemberResponse {
  groupId: number;
  memberPartyId: number;
  role?: string | null;
  sortOrder: number;
  memberDisplayName: string;
  memberSlug?: string | null;
}