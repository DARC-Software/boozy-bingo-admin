import { EventHostLinkCreate } from "./event-host-link.create";

export interface EventCreateRequest {
  parentEventId?: number | null;
  venueId: number;
  roomId: number;
  title: string;
  description?: string | null;
  backgroundUrl?: string | null;
  startTimeLocal: string; // ISO
  endTimeLocal: string;   // ISO
  timezone: string;
  hosts?: EventHostLinkCreate[];
}