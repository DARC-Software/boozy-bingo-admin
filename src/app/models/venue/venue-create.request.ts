import { VenueResponse } from "./venue.response";

export type VenueCreateRequest = Omit<VenueResponse, 'id' | 'slug' | 'createdAt' | 'updatedAt'>;