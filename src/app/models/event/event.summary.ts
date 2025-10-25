export interface EventSummary {
  id: number;
  title: string;
  description?: string | null;
  venueId: number;
  venueName?: string | null;
  roomId: number;
  roomName?: string | null;
  timezone: string;
  offsetMinutes?: number | null;
  startTimeLocal: string;
  endTimeLocal: string;
  startTimeUtc: string;
  endTimeUtc: string;
  backgroundUrl?: string | null;
}