export interface CreateGroupWithPartyRequest {
  displayName: string;
  groupName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
}