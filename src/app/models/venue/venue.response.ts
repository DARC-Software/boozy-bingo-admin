export interface VenueResponse {
  id: number;
  name: string;
  slug?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  zipCode: string;
  createdAt: string;
  updatedAt: string;
}