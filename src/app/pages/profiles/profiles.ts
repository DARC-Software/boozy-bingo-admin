import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl } from '@angular/forms';

import { PeopleService } from '../../services/people.service';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CreatePersonWithPartyRequest } from '../../models/party/person/create-person-with-party.request';
import { PersonProfileUpsertRequest } from '../../models/party/person/person-profile-upsert.request';

type PersonForm = FormGroup<{
  displayName: FormControl<string>;
  firstName: FormControl<string | null>;
  lastName: FormControl<string | null>;
  stageName: FormControl<string | null>;
  bio: FormControl<string | null>;
  avatarUrl: FormControl<string | null>;
  instagram: FormControl<string | null>;
  tiktok: FormControl<string | null>;
  facebook: FormControl<string | null>;
}>;

@Component({
  selector: 'app-profiles',
  standalone: true,
  templateUrl: './profiles.html',
  styleUrls: ['./profiles.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressBarModule, MatSnackBarModule, MatTableModule,
    MatIconModule, MatDividerModule, MatTooltipModule
  ]
})
export class Profiles implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(PeopleService);
  private snack = inject(MatSnackBar);

  form: PersonForm = this.fb.nonNullable.group({
    displayName: this.fb.nonNullable.control('', { validators: [Validators.required, Validators.minLength(2)] }),
    firstName: this.fb.control<string | null>(null),
    lastName: this.fb.control<string | null>(null),
    stageName: this.fb.control<string | null>(null),
    bio: this.fb.control<string | null>(null),
    avatarUrl: this.fb.control<string | null>(null),
    instagram: this.fb.control<string | null>(null),
    tiktok: this.fb.control<string | null>(null),
    facebook: this.fb.control<string | null>(null),
  });

  isCreating = this.svc.isCreating;
  isLoading  = this.svc.isLoading;
  error      = this.svc.error;

  displayedColumns: string[] = ['displayName', 'stageName', 'actions'];
  peopleRows = this.svc.allPeopleRows;

  search = signal<string>('');
  filteredPeople = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.peopleRows();
    if (!q) return list;
    return list.filter(p =>
      [p.displayName, p.stageName ?? ''].join(' ').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.svc.loadPeopleRows(200, 0);
  }

  async submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const v = this.form.getRawValue();
    const payload: CreatePersonWithPartyRequest = {
      displayName: v.displayName,
      firstName: v.firstName,
      lastName: v.lastName,
      stageName: v.stageName,
      bio: v.bio,
      avatarUrl: v.avatarUrl,
      instagram: v.instagram,
      tiktok: v.tiktok,
      facebook: v.facebook
    };

    try {
      const res = await this.svc.createPerson(payload);
      this.snack.open(`Created person "${res.party.displayName}"`, 'OK', { duration: 3000 });
      this.form.reset();
      await this.svc.loadPeopleRows(200, 0);
    } catch {
      this.snack.open(this.error() || 'Failed to create person', 'OK', { duration: 3000 });
    }
  }

  async refreshList() {
    await this.svc.loadPeopleRows(200, 0, this.search());
  }

  async editPerson(partyId: number, currentDisplayName: string) {
    const newDisplay = prompt('Edit display name:', currentDisplayName);
    if (newDisplay == null || !newDisplay.trim() || newDisplay === currentDisplayName) return;
    try {
      await this.svc.updatePersonProfile(partyId, { displayName: newDisplay.trim() } as PersonProfileUpsertRequest);
      this.snack.open('Person updated.', 'OK', { duration: 2500 });
      await this.svc.loadPeopleRows(200, 0, this.search());
    } catch {
      this.snack.open(this.error() || 'Failed to update person', 'OK', { duration: 3000 });
    }
  }

  async deletePerson(partyId: number, displayName: string) {
    if (!confirm(`Delete "${displayName}"? This cannot be undone.`)) return;
    try {
      await this.svc.deletePerson(partyId);
      this.snack.open('Person deleted.', 'OK', { duration: 2500 });
      await this.svc.loadPeopleRows(200, 0, this.search());
    } catch {
      this.snack.open(this.error() || 'Failed to delete person', 'OK', { duration: 3000 });
    }
  }
}