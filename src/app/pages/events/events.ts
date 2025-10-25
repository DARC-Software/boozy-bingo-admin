import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl } from '@angular/forms';

import { EventService } from '../../services/event.service';
import { VenueService } from '../../services/venue.service';
import { RoomService } from '../../services/room.service';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EventCreateRequest } from '../../models/event/event-create.request';
import { EventUpdateRequest } from '../../models/event/event-update.request';
import { EventSummary } from '../../models/event/event.summary';

type EventForm = FormGroup<{
  venueId: FormControl<number | null>;
  roomId: FormControl<number | null>;
  title: FormControl<string>;
  description: FormControl<string | null>;
  startTimeLocal: FormControl<string>;
  endTimeLocal: FormControl<string>;
  timezone: FormControl<string>;
}>;

@Component({
  selector: 'app-events',
  standalone: true,
  templateUrl: './events.html',
  styleUrls: ['./events.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatProgressBarModule, MatSnackBarModule, MatTableModule, MatIconModule, MatTooltipModule
  ]
})
export class Events implements OnInit {
  private fb = inject(FormBuilder);
  private events = inject(EventService);
  private venuesSvc = inject(VenueService);
  private roomsSvc = inject(RoomService);
  private snack = inject(MatSnackBar);

  form: EventForm = this.fb.nonNullable.group({
    venueId: this.fb.control<number | null>(null, { validators: [Validators.required] }),
    roomId: this.fb.control<number | null>(null, { validators: [Validators.required] }),
    title: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    description: this.fb.control<string | null>(null),
    startTimeLocal: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    endTimeLocal: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    timezone: this.fb.nonNullable.control('America/New_York', { validators: [Validators.required] }),
  });

  isLoading = this.events.isLoading;
  isMutating = this.events.isMutating;
  error = this.events.error;

  venues = this.venuesSvc.allVenues;
  roomsFor = (venueId: number) => this.roomsSvc.roomsForVenue(venueId);
  selectedVenueId = signal<number | null>(null);

  displayedColumns = ['title', 'when', 'room', 'actions'];
  allEvents = this.events.allEvents;

  search = signal<string>('');
  filteredEvents = computed<EventSummary[]>(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.allEvents();
    if (!q) return list;
    return list.filter(e => (e.title ?? '').toLowerCase().includes(q));
  });

  ngOnInit(): void {
    this.venuesSvc.loadVenues(200, 0);
  }

  onVenueChange() {
    const id = this.form.value.venueId!;
    this.selectedVenueId.set(id);
    this.roomsSvc.loadRooms(id);
  }

  async submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const body: EventCreateRequest = {
      venueId: v.venueId!, roomId: v.roomId!, title: v.title,
      description: v.description || null,
      startTimeLocal: v.startTimeLocal, endTimeLocal: v.endTimeLocal,
      timezone: v.timezone, hosts: []
    };
    try {
      await this.events.createEvent(body);
      this.snack.open('Event created.', 'OK', { duration: 2200 });
      if (this.selectedVenueId()) this.reloadVenueEvents(this.selectedVenueId()!);
      this.form.patchValue({ title: '', description: null });
    } catch {
      this.snack.open(this.error() || 'Failed to create event', 'OK', { duration: 3000 });
    }
  }

  async reloadVenueEvents(venueId: number | null) {
    if (!venueId) return;
    await this.events.listByVenue(venueId, 100, 0);
  }

  async editTitle(id: number, current: string) {
    const next = prompt('Edit title', current);
    if (next == null || !next.trim() || next === current) return;
    try {
      await this.events.updateEvent(id, { title: next.trim() } as EventUpdateRequest);
      this.snack.open('Event updated.', 'OK', { duration: 1800 });
      if (this.selectedVenueId()) this.reloadVenueEvents(this.selectedVenueId()!);
    } catch {
      this.snack.open(this.error() || 'Failed to update', 'OK', { duration: 3000 });
    }
  }

  async deleteEvent(id: number) {
    if (!confirm('Delete this event?')) return;
    try {
      await this.events.deleteEvent(id);
      this.snack.open('Event deleted.', 'OK', { duration: 1800 });
      if (this.selectedVenueId()) this.reloadVenueEvents(this.selectedVenueId()!);
    } catch {
      this.snack.open(this.error() || 'Failed to delete', 'OK', { duration: 3000 });
    }
  }
}