export interface GroupMemberCreateRequest {
  memberPartyId: number;
  role?: string | null;
  sortOrder?: number | null;
}