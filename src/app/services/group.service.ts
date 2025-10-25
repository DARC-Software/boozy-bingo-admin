// src/app/services/groups.service.ts
import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.local';
import { GroupProfileListRow } from '../models/party/group/group-profile-list.row';
import { GroupMemberResponse } from '../models/party/group/group-member.response';
import { PageResponse } from '../models/page.response';
import { GroupProfileGetResponse } from '../models/party/group/group-profile-get.response';
import { CreateGroupWithPartyRequest } from '../models/party/group/create-group-with-party.request';
import { PartyWithGroupProfileResponse } from '../models/party/group/party-with-group-profile.response';
import { GroupProfileUpsertRequest } from '../models/party/group/group-profile-upsert.request';
import { GroupMemberCreateRequest } from '../models/party/group/group-member-create.request';
import { GroupMemberUpdateRequest } from '../models/party/group/group-member-update.request';

@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly baseUrl = environment.apiBase;

  private groups = signal<GroupProfileListRow[]>([]);
  private total = signal<number>(0);
  private loading = signal<boolean>(false);
  private creating = signal<boolean>(false);
  private lastError = signal<string | null>(null);
  private membersMap = signal<Record<number, GroupMemberResponse[]>>({}); // key: groupId

  readonly allGroups = computed(() => this.groups());
  readonly totalCount = computed(() => this.total());
  readonly isLoading = computed(() => this.loading());
  readonly isCreating = computed(() => this.creating());
  readonly error = computed(() => this.lastError());

  membersForGroup(groupId: number) {
    return computed<GroupMemberResponse[]>(() => this.membersMap()[groupId] ?? []);
  }

  constructor(private http: HttpClient) {}

  async loadGroups(limit = 50, offset = 0, q = ''): Promise<void> {
    this.lastError.set(null);
    this.loading.set(true);
    try {
      let params = new HttpParams().set('limit', limit).set('offset', offset);
      if (q.trim()) params = params.set('q', q.trim());

      const res = await firstValueFrom(
        this.http.get<PageResponse<GroupProfileListRow>>(`${this.baseUrl}/profiles/groups`, { params })
      );
      this.groups.set(res.items ?? []);
      this.total.set(res.total ?? 0);
    } catch (e) {
      this.handle(e, 'Failed to load groups');
    } finally {
      this.loading.set(false);
    }
  }

  async getGroupProfile(partyId: number): Promise<GroupProfileGetResponse> {
    return firstValueFrom(this.http.get<GroupProfileGetResponse>(`${this.baseUrl}/profiles/groups/${partyId}`));
  }

  async createGroup(body: CreateGroupWithPartyRequest): Promise<PartyWithGroupProfileResponse> {
    this.lastError.set(null);
    this.creating.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<PartyWithGroupProfileResponse>(`${this.baseUrl}/parties/groups`, body)
      );
      // optional: prepend to list using created.profile
      this.groups.update(list => [{ 
          partyId: created.party.id, 
          displayName: created.party.displayName, 
          slug: created.party.slug, 
          groupName: created.profile.groupName, 
          avatarUrl: created.profile.avatarUrl,
          instagram: created.profile.instagram,
          tiktok: created.profile.tiktok,
          facebook: created.profile.facebook
        }, ...list]);
      this.total.update(t => t + 1);
      return created;
    } catch (e) {
      this.handle(e, 'Failed to create group');
      throw e;
    } finally {
      this.creating.set(false);
    }
  }

  async updateGroupProfile(partyId: number, patch: GroupProfileUpsertRequest): Promise<GroupProfileGetResponse> {
    try {
      const updated = await firstValueFrom(
        this.http.patch<GroupProfileGetResponse>(`${this.baseUrl}/profiles/groups/${partyId}`, patch)
      );
      // reconcile list
      this.groups.update(list =>
        list.map(g => (g.partyId === partyId
          ? { ...g, displayName: updated.displayName, slug: updated.slug, groupName: updated.groupName }
          : g))
      );
      return updated;
    } catch (e) {
      this.handle(e, 'Failed to update group');
      throw e;
    }
  }

  async deleteGroup(partyId: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.baseUrl}/profiles/groups/${partyId}`));
      this.groups.update(list => list.filter(g => g.partyId !== partyId));
      this.total.update(t => Math.max(0, t - 1));
    } catch (e) {
      this.handle(e, 'Failed to delete group');
      throw e;
    }
  }

  async loadMembers(groupId: number): Promise<void> {
    this.lastError.set(null);
    try {
      const url = `${this.baseUrl}/parties/groups/${groupId}/members`;
      const res = await firstValueFrom(
        this.http.get<{ items: GroupMemberResponse[]; total: number }>(url)
      );
      this.membersMap.update(map => ({ ...map, [groupId]: res.items ?? [] }));
    } catch (e) {
      this.handle(e, 'Failed to load members');
    }
  }

  async addMember(groupId: number, req: GroupMemberCreateRequest): Promise<void> {
    this.lastError.set(null);
    try {
      const url = `${this.baseUrl}/parties/groups/${groupId}/members`;
      await firstValueFrom(this.http.post(url, req));
      await this.loadMembers(groupId);
    } catch (e) {
      this.handle(e, 'Failed to add member');
      throw e;
    }
  }

  async updateMember(groupId: number, memberPartyId: number, req: GroupMemberUpdateRequest): Promise<void> {
    this.lastError.set(null);
    try {
      const url = `${this.baseUrl}/parties/groups/${groupId}/members/${memberPartyId}`;
      await firstValueFrom(this.http.patch(url, req));
      await this.loadMembers(groupId);
    } catch (e) {
      this.handle(e, 'Failed to update member');
      throw e;
    }
  }

  async removeMember(groupId: number, memberPartyId: number): Promise<void> {
    this.lastError.set(null);
    try {
      const url = `${this.baseUrl}/parties/groups/${groupId}/members/${memberPartyId}`;
      await firstValueFrom(this.http.delete(url));
      await this.loadMembers(groupId);
    } catch (e) {
      this.handle(e, 'Failed to remove member');
      throw e;
    }
  }

  private handle(e: any, fallback: string) {
    const msg = e?.error?.message || e?.message || fallback;
    this.lastError.set(msg);
    console.error('[GroupService]', msg, e as HttpErrorResponse);
  }
}