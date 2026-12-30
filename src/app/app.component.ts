import { Component, inject } from '@angular/core';
import { JourneyStateService } from 'src/app/services/journey-state.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'KK_2457_';
  readonly journeyState = inject(JourneyStateService);
}
