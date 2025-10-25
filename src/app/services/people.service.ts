// src/app/services/people.service.ts
import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.local';
import { PartyWithPersonProfileResponse } from '../models/party/person/party-with-person-profile.response';
import { PageResponse } from '../models/page.response';
import { CreatePersonWithPartyRequest } from '../models/party/person/create-person-with-party.request';
import { PersonProfileGetResponse } from '../models/party/person/person-profile-get.response';
import { PersonProfileUpsertRequest } from '../models/party/person/person-profile-upsert.request';

type Id = number;

@Injectable({ providedIn: 'root' })
export class PeopleService {
  private readonly baseUrl = environment.apiBase;

  private people = signal<PartyWithPersonProfileResponse[]>([]);
  private peopleRows = signal<Array<{ partyId: number; displayName: string; stageName?: string | null }>>([]);
  private total = signal<number>(0);
  private loading = signal<boolean>(false);
  private creating = signal<boolean>(false);
  private saving = signal<boolean>(false);
  private lastError = signal<string | null>(null);
  
  readonly allPeople = computed(() => this.people());
  readonly allPeopleRows = computed(() => this.peopleRows());
  readonly totalCount = computed(() => this.total());
  readonly isLoading = computed(() => this.loading());
  readonly isCreating = computed(() => this.creating());
  readonly isSaving = computed(() => this.saving());
  readonly error = computed(() => this.lastError());

  constructor(private http: HttpClient) {}

  // LIST lightweight rows then join with /profiles/{id} only if needed
  async loadPeople(limit = 50, offset = 0, q = ''): Promise<void> {
    this.lastError.set(null);
    this.loading.set(true);
    try {
      let params = new HttpParams().set('limit', limit).set('offset', offset);
      if (q.trim()) params = params.set('q', q.trim());

      // /api/profiles/persons → PageResponse<PersonProfileListRow>
      const res = await firstValueFrom(
        this.http.get<PageResponse<any>>(`${this.baseUrl}/profiles/persons`, { params })
      );

      // If your UI expects PartyWithPersonProfileResponse, you can map here by fetching each profile’s party info.
      // For now, keep an empty list and fetch detail per row when opening a profile.
      this.people.set([]); // optional: or store rows in a separate signal
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handleHttpError(e, 'Failed to load people');
    } finally {
      this.loading.set(false);
    }
  }

  // Lightweight list for dropdowns/tables
  async loadPeopleRows(limit = 50, offset = 0, q = ''): Promise<void> {
    this.lastError.set(null);
    this.loading.set(true);
    try {
      let params = new HttpParams().set('limit', limit).set('offset', offset);
      if (q.trim()) params = params.set('q', q.trim());
      const res = await firstValueFrom(
        this.http.get<PageResponse<any>>(`${this.baseUrl}/profiles/persons`, { params })
      );
      this.peopleRows.set(
        (res.items ?? []).map((r: any) => ({
          partyId: r.partyId,
          displayName: r.displayName,
          stageName: r.stageName
        }))
      );
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handleHttpError(e, 'Failed to load people');
    } finally {
      this.loading.set(false);
    }
  }

  // CREATE (party + profile)
  async createPerson(req: CreatePersonWithPartyRequest): Promise<PartyWithPersonProfileResponse> {
    this.lastError.set(null);
    this.creating.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<PartyWithPersonProfileResponse>(`${this.baseUrl}/parties/persons`, req)
      );
      this.people.update(list => [created, ...list]);
      this.total.update(t => t + 1);
      return created;
    } catch (e) {
      this.handleHttpError(e, 'Failed to create person');
      throw e;
    } finally {
      this.creating.set(false);
    }
  }

  // GET SINGLE PROFILE
  async getPersonProfile(partyId: Id): Promise<PersonProfileGetResponse> {
    return firstValueFrom(this.http.get<PersonProfileGetResponse>(`${this.baseUrl}/profiles/persons/${partyId}`));
  }

  // UPDATE PROFILE (PATCH)
  async updatePersonProfile(partyId: Id, patch: PersonProfileUpsertRequest): Promise<PersonProfileGetResponse> {
    this.lastError.set(null);
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<PersonProfileGetResponse>(`${this.baseUrl}/profiles/persons/${partyId}`, patch)
      );
      // Optionally reconcile if you keep a joined list
      return updated;
    } catch (e) {
      this.handleHttpError(e, 'Failed to update person');
      throw e;
    } finally {
      this.saving.set(false);
    }
  }

  // DELETE PROFILE
  async deletePerson(partyId: Id): Promise<void> {
    this.lastError.set(null);
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`${this.baseUrl}/profiles/persons/${partyId}`));
      this.people.update(list => list.filter(p => p.party.id !== partyId));
      this.total.update(t => Math.max(0, t - 1));
    } catch (e) {
      this.handleHttpError(e, 'Failed to delete person');
      throw e;
    } finally {
      this.saving.set(false);
    }
  }

  private handleHttpError(e: unknown, fallback: string) {
    const err = e as HttpErrorResponse;
    const msg = (err?.error as any)?.message ?? err?.message ?? fallback;
    this.lastError.set(msg);
    console.error('[PeopleService]', msg, err);
  }
}