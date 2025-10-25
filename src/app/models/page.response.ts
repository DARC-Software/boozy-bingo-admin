export interface PageResponse<T> {
  items: T[];
  limit: number;
  offset: number;
  total: number;
}