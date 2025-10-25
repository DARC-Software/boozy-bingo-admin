import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { Events } from './pages/events/events';
import { Venues } from './pages/venues/venues';
import { Profiles } from './pages/profiles/profiles';
import { Groups } from './pages/groups/groups';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
    },
    {
        path: 'dashboard',
        component: Dashboard
    },
    {
        path: 'events',
        component: Events
    },
    {
        path: 'venues',
        component: Venues
    },
    {
        path: 'profiles',
        component: Profiles
    },
    {
        path: 'groups',
        component: Groups
    },
];
