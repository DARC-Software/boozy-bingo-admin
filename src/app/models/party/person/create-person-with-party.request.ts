export interface CreatePersonWithPartyRequest {
  displayName: string;
  firstName?: string | null;
  lastName?: string | null;
  stageName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
}