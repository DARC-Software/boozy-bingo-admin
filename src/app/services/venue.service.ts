// src/app/services/venue.service.ts
import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.local';
import { PageResponse } from '../models/page.response';
import { VenueResponse } from '../models/venue/venue.response';
import { VenueCreateRequest } from '../models/venue/venue-create.request';
import { VenueUpdateRequest } from '../models/venue/venue-update.request';

type Id = number;

@Injectable({ providedIn: 'root' })
export class VenueService {
  private readonly baseUrl = environment.apiBase; // e.g. http://localhost:8080/api

  private venues = signal<VenueResponse[]>([]);
  private total = signal<number>(0);
  private loading = signal<boolean>(false);
  private creating = signal<boolean>(false);
  private saving = signal<boolean>(false);
  private lastError = signal<string | null>(null);

  readonly allVenues = computed(() => this.venues());
  readonly totalCount = computed(() => this.total());
  readonly isLoading = computed(() => this.loading());
  readonly isCreating = computed(() => this.creating());
  readonly isSaving = computed(() => this.saving());
  readonly error = computed(() => this.lastError());

  constructor(private http: HttpClient) {}

  async loadVenues(limit = 50, offset = 0): Promise<void> {
    this.lastError.set(null);
    this.loading.set(true);
    try {
      const params = new HttpParams().set('limit', limit).set('offset', offset);
      const res = await firstValueFrom(
        this.http.get<PageResponse<VenueResponse>>(`${this.baseUrl}/venues`, { params })
      );
      this.venues.set(res.items ?? []);
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handleHttpError(e, 'Failed to load venues');
    } finally {
      this.loading.set(false);
    }
  }

  async getVenue(id: Id): Promise<VenueResponse> {
    return firstValueFrom(this.http.get<VenueResponse>(`${this.baseUrl}/venues/${id}`));
  }

  async createVenue(req: VenueCreateRequest): Promise<VenueResponse> {
    this.lastError.set(null);
    this.creating.set(true);
    try {
      const created = await firstValueFrom(this.http.post<VenueResponse>(`${this.baseUrl}/venues`, req));
      this.venues.update(list => [created, ...list]);
      this.total.update(t => t + 1);
      return created;
    } catch (e) {
      this.handleHttpError(e, 'Failed to create venue');
      throw e;
    } finally {
      this.creating.set(false);
    }
  }

  async updateVenue(id: Id, payload: VenueUpdateRequest): Promise<VenueResponse> {
    this.lastError.set(null);
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<VenueResponse>(`${this.baseUrl}/venues/${id}`, payload)
      );
      this.venues.update(list => list.map(v => (v.id === id ? updated : v)));
      return updated;
    } catch (e) {
      this.handleHttpError(e, 'Failed to update venue');
      throw e;
    } finally {
      this.saving.set(false);
    }
  }

  async deleteVenue(id: Id): Promise<void> {
    this.lastError.set(null);
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`${this.baseUrl}/venues/${id}`));
      this.venues.update(list => list.filter(v => v.id !== id));
      this.total.update(t => Math.max(0, t - 1));
    } catch (e) {
      this.handleHttpError(e, 'Failed to delete venue');
      throw e;
    } finally {
      this.saving.set(false);
    }
  }

  private handleHttpError(e: unknown, fallback: string) {
    const err = e as HttpErrorResponse;
    const msg = (err?.error as any)?.message ?? err?.message ?? fallback;
    this.lastError.set(msg);
    console.error('[VenueService]', msg, err);
  }
}