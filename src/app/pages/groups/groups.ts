import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl } from '@angular/forms';

import { GroupService } from '../../services/group.service';
import { PeopleService } from '../../services/people.service';
import { GroupProfileListRow } from '../../models/party/group/group-profile-list.row';
import { CreateGroupWithPartyRequest } from '../../models/party/group/create-group-with-party.request';
import { GroupMemberResponse } from '../../models/party/group/group-member.response';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

type CreateGroupForm = FormGroup<{
  displayName: FormControl<string>;
  groupName: FormControl<string>;
  bio: FormControl<string>;
  avatarUrl: FormControl<string>;
  instagram: FormControl<string>;
  tiktok: FormControl<string>;
  facebook: FormControl<string>;
}>;

@Component({
  selector: 'app-groups',
  standalone: true,
  templateUrl: './groups.html',
  styleUrls: ['./groups.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressBarModule, MatSnackBarModule, MatTableModule, MatIconModule,
    MatDividerModule, MatTooltipModule, MatSelectModule, MatExpansionModule
  ]
})
export class Groups implements OnInit {
  private fb = inject(FormBuilder);
  private snack = inject(MatSnackBar);
  groupService = inject(GroupService);
  peopleService = inject(PeopleService);

  form: CreateGroupForm = this.fb.nonNullable.group({
    displayName: this.fb.nonNullable.control('', { validators: [Validators.required, Validators.minLength(2)] }),
    groupName:   this.fb.nonNullable.control('', { validators: [Validators.required, Validators.minLength(2)] }),
    bio:         this.fb.nonNullable.control(''),
    avatarUrl:   this.fb.nonNullable.control(''),
    instagram:   this.fb.nonNullable.control(''),
    tiktok:      this.fb.nonNullable.control(''),
    facebook:    this.fb.nonNullable.control(''),
  });

  isCreating = this.groupService.isCreating;
  isLoading  = this.groupService.isLoading;
  error      = this.groupService.error;

  displayedColumns = ['displayName', 'slug', 'actions'];

  groups = this.groupService.allGroups; // GroupProfileListRow[]
  search = signal<string>('');
  expanded = signal<Record<number, boolean>>({});

  peopleOptions = this.peopleService.allPeopleRows; // [{partyId, displayName, stageName?}]

  filteredGroups = computed<GroupProfileListRow[]>(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.groups();
    if (!q) return list;
    return list.filter(g =>
      [g.displayName, g.slug ?? '', g.groupName ?? ''].join(' ').toLowerCase().includes(q)
    );
  });

  membersFor(groupId: number) {
    return this.groupService.membersForGroup(groupId);
  }

  ngOnInit(): void {
    this.groupService.loadGroups();
    this.peopleService.loadPeopleRows(200, 0); // fill dropdown
  }

  isExpanded(id: number) { return !!this.expanded()[id]; }
  toggleExpand(groupId: number) {
    const map = { ...this.expanded() };
    map[groupId] = !map[groupId];
    this.expanded.set(map);
    if (map[groupId]) this.groupService.loadMembers(groupId);
  }

  async submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const body: CreateGroupWithPartyRequest = {
      displayName: v.displayName,
      groupName: v.groupName,
      bio: v.bio || null,
      avatarUrl: v.avatarUrl || null,
      instagram: v.instagram || null,
      tiktok: v.tiktok || null,
      facebook: v.facebook || null,
    };
    try {
      await this.groupService.createGroup(body);
      this.snack.open('Group created.', 'OK', { duration: 2200 });
      this.form.reset();
      this.groupService.loadGroups();
    } catch {
      this.snack.open(this.error() || 'Failed to create group', 'OK', { duration: 3000 });
    }
  }

  async addMember(groupId: number, memberPartyId: number | null, role: string | null) {
    if (!memberPartyId) return;
    try {
      await this.groupService.addMember(groupId, { memberPartyId, role: role || undefined });
      this.snack.open('Member added.', 'OK', { duration: 1800 });
      this.groupService.loadMembers(groupId);
    } catch {
      this.snack.open(this.error() || 'Failed to add member', 'OK', { duration: 3000 });
    }
  }

  async updateMemberRole(groupId: number, m: GroupMemberResponse) {
    const newRole = prompt('Edit role', m.role ?? '');
    if (newRole == null) return;
    try {
      await this.groupService.updateMember(groupId, m.memberPartyId, { role: newRole });
      this.snack.open('Role updated.', 'OK', { duration: 1800 });
      this.groupService.loadMembers(groupId);
    } catch {
      this.snack.open(this.error() || 'Failed to update role', 'OK', { duration: 3000 });
    }
  }

  async removeMember(groupId: number, m: GroupMemberResponse) {
    if (!confirm(`Remove ${m.memberDisplayName} from this group?`)) return;
    try {
      await this.groupService.removeMember(groupId, m.memberPartyId);
      this.snack.open('Member removed.', 'OK', { duration: 1800 });
      this.groupService.loadMembers(groupId);
    } catch {
      this.snack.open(this.error() || 'Failed to remove member', 'OK', { duration: 3000 });
    }
  }
}