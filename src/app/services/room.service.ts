// src/app/services/room.service.ts
import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.local';
import { RoomResponse } from '../models/room/room.response';
import { RoomCreateRequest } from '../models/room/room-create.request';
import { RoomUpdateRequest } from '../models/room/room-update.request';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private readonly baseUrl = environment.apiBase;

  private roomsByVenue = signal<Record<number, RoomResponse[]>>({});
  private loadingVenueRooms = signal<Record<number, boolean>>({});
  private mutating = signal<boolean>(false);
  private lastError = signal<string | null>(null);

  readonly isMutating = computed(() => this.mutating());
  readonly error = computed(() => this.lastError());

  constructor(private http: HttpClient) {}

  roomsForVenue(venueId: number) {
    return computed<RoomResponse[]>(() => this.roomsByVenue()[venueId] ?? []);
  }
  isLoadingVenue(venueId: number) {
    return computed<boolean>(() => this.loadingVenueRooms()[venueId] ?? false);
  }

  private setVenueLoading(venueId: number, val: boolean) {
    this.loadingVenueRooms.update(m => ({ ...m, [venueId]: val }));
  }
  private setRooms(venueId: number, rooms: RoomResponse[]) {
    this.roomsByVenue.update(m => ({ ...m, [venueId]: rooms }));
  }
  private handle(e: any, fallback: string) {
    const msg = e?.error?.message || e?.message || fallback;
    this.lastError.set(msg);
    console.error('[RoomService]', msg, e as HttpErrorResponse);
  }

  async loadRooms(venueId: number): Promise<void> {
    this.lastError.set(null);
    this.setVenueLoading(venueId, true);
    try {
      const url = `${this.baseUrl}/rooms/venue/${venueId}`;
      const rooms = await firstValueFrom(this.http.get<RoomResponse[]>(url));
      this.setRooms(venueId, rooms ?? []);
    } catch (e) {
      this.handle(e, 'Failed to load rooms');
    } finally {
      this.setVenueLoading(venueId, false);
    }
  }

  async getRoom(id: number): Promise<RoomResponse> {
    return firstValueFrom(this.http.get<RoomResponse>(`${this.baseUrl}/rooms/${id}`));
  }

  async createRoom(req: RoomCreateRequest): Promise<RoomResponse> {
    this.lastError.set(null);
    this.mutating.set(true);
    try {
      const created = await firstValueFrom(this.http.post<RoomResponse>(`${this.baseUrl}/rooms`, req));
      this.roomsByVenue.update(map => {
        const list = map[req.venueId] ?? [];
        return { ...map, [req.venueId]: [...list, created] };
      });
      return created;
    } catch (e) {
      this.handle(e, 'Failed to create room');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }

  async renameRoom(roomId: number, venueId: number, name: string): Promise<RoomResponse> {
    this.lastError.set(null);
    this.mutating.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<RoomResponse>(`${this.baseUrl}/rooms/${roomId}`, { name } as RoomUpdateRequest)
      );
      this.roomsByVenue.update(map => {
        const list = (map[venueId] ?? []).map(r => (r.id === roomId ? updated : r));
        return { ...map, [venueId]: list };
      });
      return updated;
    } catch (e) {
      this.handle(e, 'Failed to update room');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }

  async deleteRoom(roomId: number, venueId: number): Promise<void> {
    this.lastError.set(null);
    this.mutating.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`${this.baseUrl}/rooms/${roomId}`));
      this.roomsByVenue.update(map => {
        const list = (map[venueId] ?? []).filter(r => r.id !== roomId);
        return { ...map, [venueId]: list };
      });
    } catch (e) {
      this.handle(e, 'Failed to delete room');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }
}