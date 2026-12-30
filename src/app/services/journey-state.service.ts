import { inject, Injectable, signal } from '@angular/core';
export type JourneyPhase = 'LOCK' | 'PHASE_1' | 'PHASE_2' | 'PHASE_3' | 'CELEBRATION';

@Injectable({
  providedIn: 'root'
})
export class JourneyStateService {
 
readonly currentPhase = signal<JourneyPhase>('LOCK');
  readonly isUnlocked = signal<boolean>(false);

  unlock() {
    this.isUnlocked.set(true);
    this.currentPhase.set('PHASE_1');
  }

  setPhase(phase: JourneyPhase) {
    this.currentPhase.set(phase);
  }

  nextPhase() {
    const order: JourneyPhase[] = ['LOCK', 'PHASE_1', 'PHASE_2', 'PHASE_3', 'CELEBRATION'];
    const currentIndex = order.indexOf(this.currentPhase());
    if (currentIndex < order.length - 1) {
      this.currentPhase.set(order[currentIndex + 1]);
    }
  }

  restartJourney() {
    this.isUnlocked.set(false);
    this.currentPhase.set('LOCK');
  }
  constructor() { }
}
