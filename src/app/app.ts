import { Component, computed, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatToolbar } from '@angular/material/toolbar';
import { MatIcon } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { CustomSidenav } from "./components/custom-sidenav/custom-sidenav";

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterOutlet, MatToolbar, MatIcon, MatSidenavModule, CustomSidenav],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App {
  collapsed = signal(false);
  sidenavWidth = computed(() => (this.collapsed() ? "0" : "250"));
}
