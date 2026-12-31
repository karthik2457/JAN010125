import { Component, inject } from '@angular/core';
import { JourneyStateService } from 'src/app/services/journey-state.service';
import { AudioService } from 'src/app/services/audio.service';


@Component({
  selector: 'app-lock-screen',
  templateUrl: './lock-screen.component.html',
  styleUrls: ['./lock-screen.component.scss']
})
export class LockScreenComponent {
  private journeyState = inject(JourneyStateService);
  private audioService = inject(AudioService);
  

  private readonly SECRET_PASSKEY = 'BINGO010125'; // <-- change to your password
  private readonly MAX_ATTEMPTS = 3;
  private readonly LOCKOUT_SECONDS = 10;
  private readonly DEFAULT_TITLE = 'ENTER PASSKEY';
  private readonly SCRAMBLE_CHARS = '!@#$%^&*01X_';

  enteredPassword = '';
  accessDenied = false;
  errorMessage = '';
  traceLog = '';
  attempts = 0;

  // Lockout state
  isLockedOut = false;
  lockoutRemaining = 0;
  private lockoutTimer: ReturnType<typeof setInterval> | null = null;

  // Decrypting progress bar state
  isDecrypting = false;
  decryptPercent = 0;
  decryptBar = '░░░░░░░░░░';
  private decryptTimer: ReturnType<typeof setInterval> | null = null;

  // Glitch-scrambled title state
  displayTitle = this.DEFAULT_TITLE;
  private scrambleTimer: ReturnType<typeof setInterval> | null = null;

  // Lightweight Web Audio API context (lazy-initialized on first interaction)
  private audioCtx: AudioContext | null = null;

  onKeyInput(): void {
    this.playTone(920, 0.03, 'square', 0.02);
  }

  unlock(): void {
    if (this.isLockedOut || this.isDecrypting) return;

    const input = this.enteredPassword.trim();
    if (!input) return;

    if (input === this.SECRET_PASSKEY) {
      this.accessDenied = false;
      this.errorMessage = '';
      this.traceLog = '';
      this.attempts = 0;
      this.enteredPassword = '';
      this.startDecryptSequence();
    } else {
      this.handleBreach();
    }
  }

  private handleBreach(): void {
    this.attempts++;
    this.accessDenied = true;
    this.enteredPassword = '';
    this.errorMessage = `[ERR 0x403] ACCESS DENIED // ATTEMPT ${this.attempts}/${this.MAX_ATTEMPTS}`;
    this.traceLog = `LOGGED: INTRUSION_EVENT #${this.attempts} // TRACE ENABLED`;

    this.playBreachBuzz();
    this.triggerTitleScramble();

    // Red breach ripple on Jarvis HUD core
    window.dispatchEvent(new CustomEvent('jarvis-pulse', { detail: { color: 'red' } }));

    if (this.attempts >= this.MAX_ATTEMPTS) {
      this.startLockout();
    }

    setTimeout(() => {
      if (!this.isLockedOut) {
        this.accessDenied = false;
      }
    }, 1200);
  }

  private startLockout(): void {
    this.isLockedOut = true;
    this.lockoutRemaining = this.LOCKOUT_SECONDS;

    if (this.lockoutTimer) clearInterval(this.lockoutTimer);
    this.lockoutTimer = setInterval(() => {
      this.lockoutRemaining--;
      if (this.lockoutRemaining <= 0) {
        if (this.lockoutTimer) clearInterval(this.lockoutTimer);
        this.lockoutTimer = null;
        this.isLockedOut = false;
        this.accessDenied = false;
        this.attempts = 0;
        this.errorMessage = '';
        this.traceLog = '';
      }
    }, 1000);
  }

  private startDecryptSequence(): void {
    this.isDecrypting = true;
    this.decryptPercent = 0;
    this.updateDecryptBar();
    this.playUnlockChime();

    // Cyan ripple on Jarvis HUD core
    window.dispatchEvent(new CustomEvent('jarvis-pulse', { detail: { color: 'blue' } }));

    const stepMs = 40;
    const totalSteps = 20; // ~800ms total
    let step = 0;

    if (this.decryptTimer) clearInterval(this.decryptTimer);
    this.decryptTimer = setInterval(() => {
      step++;
      this.decryptPercent = Math.min(100, Math.round((step / totalSteps) * 100));
      this.updateDecryptBar();

      if (step >= totalSteps) {
        if (this.decryptTimer) clearInterval(this.decryptTimer);
        this.decryptTimer = null;
        this.isDecrypting = false;
        this.journeyState.currentPhase.set('PHASE_1');
      }
    }, stepMs);
  }

  private updateDecryptBar(): void {
    const blocks = 10;
    const filled = Math.round((this.decryptPercent / 100) * blocks);
    this.decryptBar = '█'.repeat(filled) + '░'.repeat(blocks - filled);
  }

  private triggerTitleScramble(): void {
    if (this.scrambleTimer) clearInterval(this.scrambleTimer);
    let ticks = 0;

    this.scrambleTimer = setInterval(() => {
      ticks++;
      if (ticks > 8) {
        if (this.scrambleTimer) clearInterval(this.scrambleTimer);
        this.scrambleTimer = null;
        this.displayTitle = this.DEFAULT_TITLE;
        return;
      }

      let out = '';
      for (let i = 0; i < this.DEFAULT_TITLE.length; i++) {
        const ch = this.DEFAULT_TITLE[i];
        out +=
          ch !== ' ' && Math.random() < 0.55
            ? this.SCRAMBLE_CHARS[Math.floor(Math.random() * this.SCRAMBLE_CHARS.length)]
            : ch;
      }
      this.displayTitle = out;
    }, 45);
  }

  private getAudioCtx(): AudioContext | null {
    try {
      if (!this.audioCtx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctx) this.audioCtx = new Ctx();
      }
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.04,
    delay = 0
  ): void {
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  private playBreachBuzz(): void {
    this.playTone(135, 0.16, 'sawtooth', 0.06, 0);
    this.playTone(110, 0.22, 'sawtooth', 0.05, 0.1);
  }

  private playUnlockChime(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.045, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.045, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.05, 0.18);
  }

  ngOnDestroy(): void {
    if (this.lockoutTimer) clearInterval(this.lockoutTimer);
    if (this.decryptTimer) clearInterval(this.decryptTimer);
    if (this.scrambleTimer) clearInterval(this.scrambleTimer);
    if (this.audioCtx) this.audioCtx.close().catch(() => {});
  }
}
