// src/app/services/events.service.ts
import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.local';
import { PageResponse } from '../models/page.response';
import { EventSummary } from '../models/event/event.summary';
import { EventCreateRequest } from '../models/event/event-create.request';
import { EventUpdateRequest } from '../models/event/event-update.request';

type Id = number;

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly baseUrl = environment.apiBase;

  private events = signal<EventSummary[]>([]);
  private total = signal<number>(0);
  private loading = signal<boolean>(false);
  private mutating = signal<boolean>(false);
  private lastError = signal<string | null>(null);

  readonly allEvents = computed(() => this.events());
  readonly totalCount = computed(() => this.total());
  readonly isLoading = computed(() => this.loading());
  readonly isMutating = computed(() => this.mutating());
  readonly error = computed(() => this.lastError());

  constructor(private http: HttpClient) {}

  async listByVenue(venueId: Id, limit = 50, offset = 0): Promise<void> {
    this.loading.set(true);
    this.lastError.set(null);
    try {
      const params = new HttpParams().set('limit', limit).set('offset', offset);
      const res = await firstValueFrom(
        this.http.get<PageResponse<EventSummary>>(`${this.baseUrl}/venues/${venueId}/events`, { params })
      );
      this.events.set(res.items ?? []);
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handle(e, 'Failed to load events for venue');
    } finally {
      this.loading.set(false);
    }
  }

  async listByHost(hostId: Id, limit = 50, offset = 0): Promise<void> {
    this.loading.set(true);
    this.lastError.set(null);
    try {
      const params = new HttpParams().set('limit', limit).set('offset', offset);
      const res = await firstValueFrom(
        this.http.get<PageResponse<EventSummary>>(`${this.baseUrl}/hosts/${hostId}/events`, { params })
      );
      this.events.set(res.items ?? []);
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handle(e, 'Failed to load events for host');
    } finally {
      this.loading.set(false);
    }
  }

  async getEvent(id: Id): Promise<EventSummary> {
    return firstValueFrom(this.http.get<EventSummary>(`${this.baseUrl}/events/${id}`));
  }

  async createEvent(req: EventCreateRequest): Promise<EventSummary> {
    this.mutating.set(true);
    this.lastError.set(null);
    try {
      const created = await firstValueFrom(this.http.post<EventSummary>(`${this.baseUrl}/events`, req));
      this.events.update(list => [created, ...list]);
      this.total.update(t => t + 1);
      return created;
    } catch (e) {
      this.handle(e, 'Failed to create event');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }

  async updateEvent(id: Id, patch: EventUpdateRequest): Promise<EventSummary> {
    this.mutating.set(true);
    this.lastError.set(null);
    try {
      const updated = await firstValueFrom(
        this.http.patch<EventSummary>(`${this.baseUrl}/events/${id}`, patch)
      );
      this.events.update(list => list.map(ev => (ev.id === id ? updated : ev)));
      return updated;
    } catch (e) {
      this.handle(e, 'Failed to update event');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }

  async deleteEvent(id: Id): Promise<void> {
    this.mutating.set(true);
    this.lastError.set(null);
    try {
      await firstValueFrom(this.http.delete<void>(`${this.baseUrl}/events/${id}`));
      this.events.update(list => list.filter(ev => ev.id !== id));
      this.total.update(t => Math.max(0, t - 1));
    } catch (e) {
      this.handle(e, 'Failed to delete event');
      throw e;
    } finally {
      this.mutating.set(false);
    }
  }

  private handle(e: any, fallback: string) {
    const msg = e?.error?.message || e?.message || fallback;
    this.lastError.set(msg);
    console.error('[EventsService]', msg, e as HttpErrorResponse);
  }
}