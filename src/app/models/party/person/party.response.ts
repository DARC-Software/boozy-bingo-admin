export interface PartyResponse {
  id: number;
  type: 'PERSON' | 'GROUP';
  displayName: string;
  slug?: string | null;
}