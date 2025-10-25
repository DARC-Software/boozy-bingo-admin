// src/app/pages/venues/venues.ts
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';

import { VenueService } from '../../services/venue.service';
import { RoomService } from '../../services/room.service';
import { VenueResponse } from '../../models/venue/venue.response';
import { RoomResponse } from '../../models/room/room.response';

type VenueForm = FormGroup<{
  name: FormControl<string>;
  addressLine1: FormControl<string>;
  addressLine2: FormControl<string>;
  city: FormControl<string>;
  state: FormControl<string>;
  zipCode: FormControl<string>;
}>;

@Component({
  selector: 'app-venues',
  standalone: true,
  templateUrl: './venues.html',
  styleUrls: ['./venues.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressBarModule, MatSnackBarModule,
    MatIconModule, MatTooltipModule,
    MatExpansionModule, MatListModule
  ]
})
export class Venues implements OnInit {
  private fb = inject(FormBuilder);
  private venuesService = inject(VenueService);
  private roomsService = inject(RoomService);
  private snack = inject(MatSnackBar);

  // --- form ---
  form: VenueForm = this.fb.nonNullable.group({
    name: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    addressLine1: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    addressLine2: this.fb.nonNullable.control(''),
    city: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    state: this.fb.nonNullable.control('', { validators: [Validators.required, Validators.maxLength(2)] }),
    zipCode: this.fb.nonNullable.control('', { validators: [Validators.required] })
  });

  // --- state from services ---
  isCreating = this.venuesService.isCreating;
  isLoading = this.venuesService.isLoading;
  error = this.venuesService.error;
  venues = this.venuesService.allVenues;

  // --- search/filter ---
  search = signal<string>('');
  filteredVenues = computed<VenueResponse[]>(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.venues();
    if (!q) return list;
    return list.filter(v =>
      [
        v.name,
        v.slug ?? '',
        v.addressLine1,
        v.addressLine2 ?? '',
        v.city,
        v.state,
        v.zipCode
      ].join(' ').toLowerCase().includes(q)
    );
  });

  // --- rooms helpers (computed per venue) ---
  roomsFor = (venueId: number) => this.roomsService.roomsForVenue(venueId);
  loadingRoomsFor = (venueId: number) => this.roomsService.isLoadingVenue(venueId);
  isMutatingRooms = this.roomsService.isMutating;
  roomsError = this.roomsService.error;

  // track expanded panel ids; with MatAccordion multiple expand works fine
  expandedIds = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.venuesService.loadVenues();
  }

  // --- venues crud ---
  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload = {
      name: v.name,
      slug: null, // API auto-slugs (as requested)
      addressLine1: v.addressLine1,
      addressLine2: v.addressLine2 || null,
      city: v.city,
      state: v.state,
      zipCode: v.zipCode
    };

    try {
      const created = await this.venuesService.createVenue(payload);
      this.snack.open(`Created venue "${created.name}"`, 'OK', { duration: 2500 });
      this.form.reset();
      this.venuesService.loadVenues();
    } catch {
      this.snack.open(this.error() || 'Failed to create venue', 'OK', { duration: 3000 });
    }
  }

  async refreshList() {
    await this.venuesService.loadVenues();
    // Optionally refresh rooms for expanded venues too
    this.expandedIds().forEach(id => this.roomsService.loadRooms(id));
  }

  async editVenue(v: VenueResponse) {
    const newName = prompt('Edit venue name:', v.name);
    if (newName == null || !newName.trim() || newName === v.name) return;
    try {
      await this.venuesService.updateVenue(v.id, { name: newName.trim() });
      this.snack.open('Venue updated.', 'OK', { duration: 2000 });
      this.venuesService.loadVenues();
    } catch {
      this.snack.open(this.error() || 'Failed to update venue', 'OK', { duration: 3000 });
    }
  }

  async deleteVenue(v: VenueResponse) {
    if (!confirm(`Delete venue "${v.name}"?\n\nNote: cannot delete if events reference this venue.`)) return;
    try {
      await this.venuesService.deleteVenue(v.id);
      this.snack.open('Venue deleted.', 'OK', { duration: 2000 });
      await this.venuesService.loadVenues();
      // drop its rooms cache
      const set = new Set(this.expandedIds());
      set.delete(v.id);
      this.expandedIds.set(set);
    } catch (e) {
      // backend likely threw FK violation; surface message
      this.snack.open(this.error() || 'Failed to delete venue (it may be used by events).', 'OK', { duration: 4000 });
    }
  }

  // --- rooms events ---
  onPanelOpened(venueId: number) {
    // mark expanded
    const set = new Set(this.expandedIds());
    set.add(venueId);
    this.expandedIds.set(set);

    // lazy-load rooms for that venue (if not loaded)
    this.roomsService.loadRooms(venueId);
  }

  onPanelClosed(venueId: number) {
    const set = new Set(this.expandedIds());
    set.delete(venueId);
    this.expandedIds.set(set);
  }

  async addRoom(v: VenueResponse) {
    const name = prompt(`New room name for "${v.name}":`);
    if (!name || !name.trim()) return;

    const payload = {
      venueId: v.id,
      name: name
    }

    try {
      await this.roomsService.createRoom(payload);
      this.snack.open('Room created.', 'OK', { duration: 2000 });
    } catch {
      this.snack.open(this.roomsError() || 'Failed to create room', 'OK', { duration: 3000 });
    }
  }

  async renameRoom(v: VenueResponse, r: RoomResponse) {
    const name = prompt('Rename room:', r.name);
    if (!name || !name.trim() || name === r.name) return;
    try {
      await this.roomsService.renameRoom(r.id, v.id, name.trim());
      this.snack.open('Room renamed.', 'OK', { duration: 2000 });
    } catch {
      this.snack.open(this.roomsError() || 'Failed to rename room', 'OK', { duration: 3000 });
    }
  }

  async deleteRoom(v: VenueResponse, r: RoomResponse) {
    if (!confirm(`Delete room "${r.name}" from "${v.name}"?`)) return;
    try {
      await this.roomsService.deleteRoom(r.id, v.id);
      this.snack.open('Room deleted.', 'OK', { duration: 2000 });
    } catch {
      this.snack.open(this.roomsError() || 'Failed to delete room', 'OK', { duration: 3000 });
    }
  }

  // trackBy helpers
  trackByVenueId = (_: number, row: VenueResponse) => row.id;
  trackByRoomId = (_: number, row: RoomResponse) => row.id;
}