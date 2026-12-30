import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  inject
} from '@angular/core';
import { JourneyStateService, JourneyPhase } from 'src/app/services/journey-state.service';
import { AudioService } from 'src/app/services/audio.service';

@Component({
  selector: 'app-jarvis-hud',
  templateUrl: './jarvis-hud.component.html',
  styleUrls: ['./jarvis-hud.component.scss']
})
export class JarvisHudComponent implements AfterViewInit, OnDestroy {
  @ViewChild('hudCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  private readonly CORE_NAME = "I'm";
  private journeyState = inject(JourneyStateService);
  private audioService = inject(AudioService);

  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private bootTime = performance.now();

  private resizeHandler = () => this.resizeCanvas();
  private mouseMoveHandler = (e: MouseEvent) => this.updatePointer(e.clientX, e.clientY);
  private touchMoveHandler = (e: TouchEvent) => {
    if (e.touches.length > 0) {
      this.updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  private actionPulseHandler = (e: Event) => {
    const custom = e as CustomEvent<{ color?: 'blue' | 'gold' | 'red' }>;
    this.triggerActionPulse(custom.detail?.color ?? 'gold');
  };

  private angle = 0;

  // Phase & binding state
  private goldOffset = 2.4;
  private goldOpacity = 0;
  private bindIntensity = 0;
  private blueShift = 0;

  // Collision shockwave, red alert flash, screen shake & scramble state
  private lastPhase: JourneyPhase = 'LOCK';
  private shockwaveRadius = 0;
  private shockwaveAlpha = 0;
  private alertFlashUntil = 0;
  private shakeIntensity = 0;
  private phaseScrambleUntil = 0;
  private readonly scrambleChars = '!@#$%^&*01X_';
  private actionPulses: Array<{
    radius: number;
    maxRadius: number;
    alpha: number;
    rgb: { r: number; g: number; b: number };
  }> = [];

  // Mouse/touch parallax & star repel coordinates
  private pointerTarget = { x: 0, y: 0 };
  private pointerSmooth = { x: 0, y: 0 };
  private pointerScreen = { x: -9999, y: -9999 };

  // Live FPS counter for bottom-left HUD ticker
  private fps = 60;
  private frameCount = 0;
  private lastFpsTime = performance.now();

  // Pure fixed colors
  private readonly BLUE_RGB = { r: 0, g: 195, b: 255 };
  private readonly GOLD_RGB = { r: 255, g: 185, b: 50 };
  private readonly RED_RGB = { r: 255, g: 42, b: 77 }; // #FF2A4D alert flash

  // Background constellations
  private constellations: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
  }> = [];

  // Bursting stars radiating outward while binding
  private stars: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    life: number;
    maxLife: number;
    rgb: { r: number; g: number; b: number };
  }> = [];

  // Aggressive cyber-sec side terminal scrolling logs
  private logScroll = 0;
  private readonly leftLogs: string[] = [
    '[WARN] CONTAINMENT: 88.4%',
    'root@MANJU:~$ override --force',
    '[OK] audio_stream: 48000Hz PCM',
    'ssh -p 2222 ghost@10.0.4.12',
    '[ALERT] FIREWALL: BYPASSED',
    'chmod +x /opt/hud/breach.sh',
    '[MEM] inject 0x7FF4A2 -> 4096MB',
    'grep -rn "OVERRIDE" /var/log/',
    '[ENC] AES-256-GCM handshake OK',
    'tail -f /var/log/kernel_panic',
    '[CPU] core_0: 94% | core_1: 89%',
    'systemctl restart containment'
  ];

  private readonly rightLogs: string[] = [
    'INIT :: override_matrix.bin',
    'ARC_REACTOR_TEMP: 348.9 K [HOT]',
    'TARGET LOCK: ACQUIRED',
    'TRACE 0x004F1A -> 0xFF2A4D',
    'BIND_VECTOR: [0.98, 0.14, 0.92]',
    'SIGNAL_GAIN: +6.4 dB [PEAK]',
    'DECRYPTING secure_stream...',
    'CHECKSUM: 9f8a7c6e... VERIFIED',
    'ORBIT_SYNC: LOCKED (60 FPS)',
    'UPLINK: elevenlabs_tts [ARMED]',
    'SHIELD_ALPHA: 0.91 -> CRITICAL',
    'STATUS: BREACH CONTAINED'
  ];

  ngAfterViewInit(): void {
    this.ctx = this.canvasRef.nativeElement.getContext('2d');
    this.resizeCanvas();
    this.initConstellations();
    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('mousemove', this.mouseMoveHandler);
    window.addEventListener('touchmove', this.touchMoveHandler, { passive: true });
    window.addEventListener('jarvis-pulse', this.actionPulseHandler);
    this.animate();
  }

  /** Trigger a cyan, gold, or red ripple from any UI action (Save Note / Add Song) */
  public triggerActionPulse(color: 'blue' | 'gold' | 'red' = 'gold'): void {
    const baseRadius = Math.min(window.innerWidth, window.innerHeight) * 0.34;
    const rgb =
      color === 'blue'
        ? this.BLUE_RGB
        : color === 'red'
        ? this.RED_RGB
        : this.GOLD_RGB;

    this.actionPulses.push({
      radius: baseRadius * 0.25,
      maxRadius: baseRadius * 1.45,
      alpha: 0.9,
      rgb
    });
  }

  private resizeCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  private updatePointer(clientX: number, clientY: number): void {
    this.pointerScreen.x = clientX;
    this.pointerScreen.y = clientY;
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    this.pointerTarget.x = nx;
    this.pointerTarget.y = ny;
  }

  private initConstellations(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.constellations = Array.from({ length: 28 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: 0.8 + Math.random() * 1.4
    }));
  }

  private animate(): void {
    this.animationFrameId = requestAnimationFrame(() => this.animate());
    if (!this.ctx) return;

    const now = performance.now();
    this.frameCount++;
    if (now - this.lastFpsTime >= 500) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsTime));
      this.frameCount = 0;
      this.lastFpsTime = now;
    }

    const canvas = this.canvasRef.nativeElement;
    const ctx = this.ctx;
    const w = canvas.width;
    const h = canvas.height;
    const baseRadius = Math.min(w, h) * 0.34;

    // Smooth parallax offset
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * 0.05;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * 0.05;
    const parallaxX = this.pointerSmooth.x * 14;
    const parallaxY = this.pointerSmooth.y * 10;

    // Subtle screen shake decay on collision
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.2) {
      shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.shakeIntensity *= 0.88;
    } else {
      this.shakeIntensity = 0;
    }

    const cx = w / 2 + parallaxX + shakeX;
    const cy = h * 0.48 + parallaxY + shakeY;

    const phase: JourneyPhase = this.journeyState.currentPhase();
    const energy = this.audioService.getFrequencyEnergy();
    const pulse = energy * 24;
    const t = now * 0.001;
    this.angle += 0.007 + energy * 0.018;

    // Trigger scramble decode, red alert flash & collision shake on phase changes
    if (phase !== this.lastPhase) {
      this.phaseScrambleUntil = now + 450;
      this.alertFlashUntil = now + 380;

      if (
        (phase === 'PHASE_3' || phase === 'CELEBRATION') &&
        this.lastPhase !== 'PHASE_3' &&
        this.lastPhase !== 'CELEBRATION'
      ) {
        this.shockwaveRadius = baseRadius * 0.25;
        this.shockwaveAlpha = 1;
        this.shakeIntensity = 6;
      }
      this.lastPhase = phase;
    }

    const isAlert = now < this.alertFlashUntil;

    // Phase positions
    let targetOffset = 2.4;
    let targetOpacity = 0;
    let targetBind = 0;
    let targetBlueShift = 0;

    if (phase === 'PHASE_2') {
      targetOffset = 0.72;
      targetOpacity = 1;
      targetBind = 0.25;
      targetBlueShift = 1;
    } else if (phase === 'PHASE_3' || phase === 'CELEBRATION') {
      targetOffset = 0;
      targetOpacity = 1;
      targetBind = 1;
      targetBlueShift = 0;
    }

    this.goldOffset += (targetOffset - this.goldOffset) * 0.035;
    this.goldOpacity += (targetOpacity - this.goldOpacity) * 0.04;
    this.bindIntensity += (targetBind - this.bindIntensity) * 0.03;
    this.blueShift += (targetBlueShift - this.blueShift) * 0.035;

    const separation = this.goldOffset * baseRadius;
    const blueX = cx - this.blueShift * (baseRadius * 0.9);
    const goldX = cx + separation + this.blueShift * (baseRadius * 0.18);

    ctx.clearRect(0, 0, w, h);

    // 0. Subtle drifting background constellations (half parallax)
    this.drawConstellations(ctx, w, h, this.pointerSmooth.x * 6, this.pointerSmooth.y * 5);

    // 1. Subtle Linux-style terminal streams
    this.logScroll += 0.35 + energy * 0.8;
    const leftLogColor = isAlert ? this.RED_RGB : this.BLUE_RGB;
    const rightLogColor = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;
    this.drawSideTerminals(ctx, w, h, leftLogColor, rightLogColor, t);

    // Additive blending so blue + gold glow together cleanly
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 2. Blue core
    this.drawJarvisCore(
      ctx,
      blueX,
      cy,
      baseRadius + pulse * 0.5,
      this.BLUE_RGB.r,
      this.BLUE_RGB.g,
      this.BLUE_RGB.b,
      this.bindIntensity > 0.5 ? 0.85 : 1,
      this.angle,
      energy,
      t
    );

    // 3. Gold core (counter-rotating)
    if (this.goldOpacity > 0.01) {
      this.drawJarvisCore(
        ctx,
        goldX,
        cy,
        baseRadius + pulse * 0.55,
        this.GOLD_RGB.r,
        this.GOLD_RGB.g,
        this.GOLD_RGB.b,
        this.goldOpacity * (this.bindIntensity > 0.5 ? 0.85 : 1),
        -this.angle * 1.08,
        energy,
        t + 1.4
      );
    }

    // 4. Intertwined flowing orbital ribbons
    if (this.bindIntensity > 0.05) {
      const midX = (blueX + goldX) / 2;
      this.drawIntertwinedRibbons(ctx, midX, cy, baseRadius * 0.92 + pulse * 0.5, this.bindIntensity, t, energy);
    }

    // 5. Bursting stars radiating outward with cursor repel
    if (this.bindIntensity > 0.15) {
      const midX = (blueX + goldX) / 2;
      this.spawnAndDrawStars(ctx, midX, cy, baseRadius * 0.4, energy);
    }

    // 6. Orbital comet trails around the outer ring in CELEBRATION
    if (phase === 'CELEBRATION') {
      this.drawOrbitalComets(ctx, cx, cy, baseRadius * 1.15, t);
    }

    // 7. Collision shockwave ring + smaller action ripples
    if (this.shockwaveAlpha > 0.01) {
      this.drawShockwave(ctx, cx, cy, baseRadius, isAlert);
    }
    this.drawActionPulses(ctx, cx, cy);
    
    ctx.restore();
    // 8b. Centered "JARVIS" label inside the sphere core
    this.drawCoreLabel(ctx, cx, cy, baseRadius, phase, energy, isAlert);

    // 8. Multi-strand energy bridge while approaching in PHASE_2
    if (phase === 'PHASE_2' && this.goldOpacity > 0.2) {
      ctx.save();
      const grad = ctx.createLinearGradient(blueX, cy, goldX, cy);
      grad.addColorStop(0, `rgba(${this.BLUE_RGB.r}, ${this.BLUE_RGB.g}, ${this.BLUE_RGB.b}, 0.85)`);
      grad.addColorStop(0.5, 'rgba(255, 250, 225, 0.95)');
      grad.addColorStop(1, `rgba(${this.GOLD_RGB.r}, ${this.GOLD_RGB.g}, ${this.GOLD_RGB.b}, ${0.85 * this.goldOpacity})`);

      for (let strand = -1; strand <= 1; strand++) {
        ctx.beginPath();
        ctx.strokeStyle = grad;
        ctx.lineWidth = strand === 0 ? 2.5 + energy * 3 : 1.2;
        ctx.shadowColor = 'rgba(255, 220, 140, 0.85)';
        ctx.shadowBlur = 8;
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const p = i / steps;
          const x = blueX + (goldX - blueX) * p;
          const wave = Math.sin(p * Math.PI * 3 + t * 5 + strand * 1.8) * (10 + energy * 18) * Math.sin(p * Math.PI);
          const y = cy + wave + strand * 10 * Math.sin(p * Math.PI);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9. Hacker-HUD chrome: corner reticles, top-left node header, bottom-left ticker, top-right clock, cursor crosshair
    this.drawCornerReticles(ctx, w, h, phase, isAlert);
    this.drawNodeHeader(ctx, phase, now, isAlert);
    this.drawStatusTicker(ctx, h, phase, energy, now, isAlert);
    this.drawHackerClock(ctx, w, phase, t, isAlert);
    this.drawTargetingCrosshair(ctx, phase, t, isAlert);
  }

  private getScrambledPhase(phase: JourneyPhase, now: number): string {
    if (now >= this.phaseScrambleUntil) return phase;
    let out = '';
    for (let i = 0; i < phase.length; i++) {
      out += Math.random() < 0.5
        ? this.scrambleChars[Math.floor(Math.random() * this.scrambleChars.length)]
        : phase[i];
    }
    return out;
  }

  private drawTargetingCrosshair(
    ctx: CanvasRenderingContext2D,
    phase: JourneyPhase,
    t: number,
    isAlert: boolean
  ): void {
    const px = this.pointerScreen.x;
    const py = this.pointerScreen.y;
    if (px < 0 || py < 0) return;

    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;

    ctx.save();
    ctx.translate(px, py);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.55)`;
    ctx.lineWidth = 1;

    // Rotating outer lock-on ring
    ctx.save();
    ctx.rotate(t * 1.4);
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Inner precision crosshair ticks
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-3, 0);
    ctx.moveTo(3, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -3);
    ctx.moveTo(0, 3);
    ctx.lineTo(0, 8);
    ctx.stroke();

    ctx.restore();
  }

  private drawNodeHeader(
    ctx: CanvasRenderingContext2D,
    phase: JourneyPhase,
    now: number,
    isAlert: boolean
  ): void {
    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;

    const totalSec = Math.floor((now - this.bootTime) / 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const uptime = `${pad(Math.floor(totalSec / 3600))}:${pad(Math.floor((totalSec % 3600) / 60))}:${pad(totalSec % 60)}`;

    const x = 24;
    const y = 26;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowBlur = 0;

    ctx.font = '10px "Consolas", "Courier New", monospace';
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.65)`;
    ctx.fillText(
  isAlert
    ? '[ALERT] OVERRIDE DETECTED // 10.0.4.12'
    : `NODE: ${this.CORE_NAME}-01 // 10.0.4.12`,
  x,
  y
);

    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.9)`;
    ctx.fillText(`UPTIME: ${uptime}  |  FIREWALL: BYPASSED`, x, y + 14);
    ctx.restore();
  }

  private drawCornerReticles(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    phase: JourneyPhase,
    isAlert: boolean
  ): void {
    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;
    const m = 12;
    const len = 18;

    ctx.save();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isAlert ? 0.9 : 0.45})`;
    ctx.lineWidth = isAlert ? 2.2 : 1.5;

    ctx.beginPath();
    // Top-left
    ctx.moveTo(m, m + len);
    ctx.lineTo(m, m);
    ctx.lineTo(m + len, m);
    // Top-right
    ctx.moveTo(w - m - len, m);
    ctx.lineTo(w - m, m);
    ctx.lineTo(w - m, m + len);
    // Bottom-left
    ctx.moveTo(m, h - m - len);
    ctx.lineTo(m, h - m);
    ctx.lineTo(m + len, h - m);
    // Bottom-right
    ctx.moveTo(w - m - len, h - m);
    ctx.lineTo(w - m, h - m);
    ctx.lineTo(w - m, h - m - len);
    ctx.stroke();

    // Live cursor coordinates on bottom-right corner
    if (this.pointerScreen.x >= 0 && this.pointerScreen.y >= 0) {
      ctx.font = '10px "Consolas", "Courier New", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.6)`;
      ctx.fillText(
        `TRG [ X:${Math.round(this.pointerScreen.x)}  Y:${Math.round(this.pointerScreen.y)} ]`,
        w - 24,
        h - 24
      );
    }

    ctx.restore();
  }

  private drawHackerClock(
    ctx: CanvasRenderingContext2D,
    w: number,
    phase: JourneyPhase,
    t: number,
    isAlert: boolean
  ): void {
    const now = new Date();
    const pad = (n: number, len = 2) => String(n).padStart(len, '0');

    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const ms = pad(Math.floor(now.getMilliseconds() / 10));
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    const cursor = Math.floor(t * 2) % 2 === 0 ? '_' : ' ';
    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;

    const x = w - 24;
    const y = 26;

    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.shadowBlur = 0;

    ctx.font = '10px "Consolas", "Courier New", monospace';
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.55)`;
    ctx.fillText(`SYS.TIME // ${dateStr} [LOCAL]`, x, y);

    ctx.font = 'bold 20px "Consolas", "Courier New", monospace';
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.9)`;
    ctx.fillText(`${hh}:${mm}:${ss}.${ms} ${cursor}`, x, y + 15);

    ctx.restore();
  }

  private drawOrbitalComets(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    orbitR: number,
    t: number
  ): void {
    const comets = [
      { speed: 0.75, offset: 0, rgb: this.BLUE_RGB },
      { speed: 0.75, offset: (Math.PI * 2) / 3, rgb: this.GOLD_RGB },
      { speed: -0.58, offset: (Math.PI * 4) / 3, rgb: this.GOLD_RGB }
    ];

    ctx.save();
    ctx.shadowBlur = 0;
    const segments = 14;

    for (const c of comets) {
      const headA = t * c.speed + c.offset;
      const dir = c.speed >= 0 ? -1 : 1;

      for (let i = 0; i < segments; i++) {
        const frac = 1 - i / segments;
        const a1 = headA + dir * i * 0.045;
        const a2 = headA + dir * (i + 1) * 0.045;
        ctx.strokeStyle = `rgba(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}, ${frac * 0.7})`;
        ctx.lineWidth = 1.2 + frac * 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, Math.min(a1, a2), Math.max(a1, a2));
        ctx.stroke();
      }

      const hx = cx + Math.cos(headA) * orbitR;
      const hy = cy + Math.sin(headA) * orbitR;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawActionPulses(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    ctx.save();
    ctx.shadowBlur = 0;

    for (let i = this.actionPulses.length - 1; i >= 0; i--) {
      const p = this.actionPulses[i];
      p.radius += 10;
      p.alpha *= 0.93;

      if (p.alpha < 0.02 || p.radius > p.maxRadius) {
        this.actionPulses.splice(i, 1);
        continue;
      }

      ctx.strokeStyle = `rgba(${p.rgb.r}, ${p.rgb.g}, ${p.rgb.b}, ${p.alpha})`;
      ctx.lineWidth = 1.5 + p.alpha * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawStatusTicker(
    ctx: CanvasRenderingContext2D,
    h: number,
    phase: JourneyPhase,
    energy: number,
    now: number,
    isAlert: boolean
  ): void {
    const x = 24;
    const y = h - 24;
    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;
    const bars = 8;
    const filled = Math.min(bars, Math.max(1, Math.round(energy * bars * 2.2)));
    const meter = '█'.repeat(filled) + '░'.repeat(bars - filled);
    const label = this.getScrambledPhase(phase, now);

    ctx.save();
    ctx.font = '11px "Consolas", "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.7)`;
    ctx.fillText(`PHASE: ${label}  |  FPS: ${this.fps}  |  SYNC: LOCKED  |  AUDIO [${meter}]`, x, y);
    ctx.restore();
  }

  private drawConstellations(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    offsetX: number,
    offsetY: number
  ): void {
    const linkDist = 135;
    ctx.save();
    ctx.shadowBlur = 0;

    for (let i = 0; i < this.constellations.length; i++) {
      const p = this.constellations[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      const px = p.x + offsetX;
      const py = p.y + offsetY;

      ctx.fillStyle = 'rgba(220, 235, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();

      for (let j = i + 1; j < this.constellations.length; j++) {
        const q = this.constellations[j];
        const qx = q.x + offsetX;
        const qy = q.y + offsetY;
        const dx = px - qx;
        const dy = py - qy;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          const alpha = (1 - dist / linkDist) * 0.1;
          ctx.strokeStyle = `rgba(200, 225, 255, ${alpha})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(qx, qy);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  private drawShockwave(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    baseRadius: number,
    isAlert: boolean
  ): void {
    this.shockwaveRadius += baseRadius * 0.065;
    this.shockwaveAlpha *= 0.94;

    ctx.save();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isAlert
      ? `rgba(${this.RED_RGB.r}, ${this.RED_RGB.g}, ${this.RED_RGB.b}, ${this.shockwaveAlpha * 0.9})`
      : `rgba(255, 240, 200, ${this.shockwaveAlpha * 0.85})`;
    ctx.lineWidth = 2 + this.shockwaveAlpha * 4;
    ctx.beginPath();
    ctx.arc(cx, cy, this.shockwaveRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${this.BLUE_RGB.r}, ${this.BLUE_RGB.g}, ${this.BLUE_RGB.b}, ${this.shockwaveAlpha * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, this.shockwaveRadius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawIntertwinedRibbons(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    intensity: number,
    t: number,
    energy: number
  ): void {
    const ribbons = [
      { tilt: 0.45, speed: 0.55, scaleY: 0.52, rgb: this.BLUE_RGB },
      { tilt: -0.45, speed: -0.5, scaleY: 0.52, rgb: this.GOLD_RGB },
      { tilt: 1.15, speed: -0.62, scaleY: 0.44, rgb: this.BLUE_RGB },
      { tilt: -1.15, speed: 0.58, scaleY: 0.44, rgb: this.GOLD_RGB },
      { tilt: 0.05, speed: 0.42, scaleY: 0.68, rgb: this.GOLD_RGB },
      { tilt: -0.05, speed: -0.4, scaleY: 0.68, rgb: this.BLUE_RGB }
    ];

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = intensity;

    for (const r of ribbons) {
      ctx.save();
      ctx.rotate(r.tilt + t * r.speed * 0.35);

      ctx.strokeStyle = `rgba(${r.rgb.r}, ${r.rgb.g}, ${r.rgb.b}, 0.55)`;
      ctx.shadowColor = `rgba(${r.rgb.r}, ${r.rgb.g}, ${r.rgb.b}, 0.95)`;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 4 + energy * 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * r.scaleY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * r.scaleY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  private spawnAndDrawStars(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spawnRadius: number,
    energy: number
  ): void {
    const emitCount = energy > 0.15 ? 2 : 1;
    for (let i = 0; i < emitCount; i++) {
      if (this.stars.length >= 70) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.6 + energy * 2.5;
      const pick = Math.random();
      const rgb =
        pick < 0.4
          ? this.BLUE_RGB
          : pick < 0.8
          ? this.GOLD_RGB
          : { r: 255, g: 255, b: 255 };

      this.stars.push({
        x: cx + Math.cos(angle) * (spawnRadius * Math.random()),
        y: cy + Math.sin(angle) * (spawnRadius * Math.random()),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.2 + Math.random() * 2.2,
        life: 0,
        maxLife: 60 + Math.random() * 70,
        rgb
      });
    }

    const repelRadius = 110;
    ctx.save();
    ctx.shadowBlur = 0;
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];

      const dx = s.x - this.pointerScreen.x;
      const dy = s.y - this.pointerScreen.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < repelRadius) {
        const force = (1 - dist / repelRadius) * 0.45;
        s.vx += (dx / dist) * force;
        s.vy += (dy / dist) * force;
      }

      s.x += s.vx;
      s.y += s.vy;
      s.life++;

      if (s.life >= s.maxLife) {
        this.stars.splice(i, 1);
        continue;
      }

      const alpha = 1 - s.life / s.maxLife;

      ctx.fillStyle = `rgba(${s.rgb.r}, ${s.rgb.g}, ${s.rgb.b}, ${alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${s.rgb.r}, ${s.rgb.g}, ${s.rgb.b}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();

      if (s.size > 2.3) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
        ctx.lineWidth = 0.8;
        const arm = s.size * 2.2;
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y);
        ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm);
        ctx.lineTo(s.x, s.y + arm);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawSideTerminals(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    leftRgb: { r: number; g: number; b: number },
    rightRgb: { r: number; g: number; b: number },
    t: number
  ): void {
    if (w < 820) return;

    const lineHeight = 20;
    const marginX = 24;
    const visibleLines = Math.min(18, Math.floor((h * 0.65) / lineHeight));
    const startY = (h - visibleLines * lineHeight) / 2;
    const cursorOn = Math.floor(t * 2) % 2 === 0;

    ctx.save();
    ctx.font = '11px "Consolas", "Courier New", monospace';
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    for (let i = 0; i < visibleLines; i++) {
      const idx = (i + Math.floor(this.logScroll * 0.08)) % this.leftLogs.length;
      const fade = Math.sin((i / (visibleLines - 1)) * Math.PI);
      ctx.fillStyle = `rgba(${leftRgb.r}, ${leftRgb.g}, ${leftRgb.b}, ${0.22 + fade * 0.34})`;
      const text = i === visibleLines - 1 && cursorOn ? `${this.leftLogs[idx]} _` : this.leftLogs[idx];
      ctx.fillText(text, marginX, startY + i * lineHeight);
    }

    ctx.textAlign = 'right';
    for (let i = 0; i < visibleLines; i++) {
      const idx = (i + Math.floor(this.logScroll * 0.06) + 3) % this.rightLogs.length;
      const fade = Math.sin((i / (visibleLines - 1)) * Math.PI);
      ctx.fillStyle = `rgba(${rightRgb.r}, ${rightRgb.g}, ${rightRgb.b}, ${0.22 + fade * 0.34})`;
      const text = i === 0 && cursorOn ? `> ${this.rightLogs[idx]}` : this.rightLogs[idx];
      ctx.fillText(text, w - marginX, startY + i * lineHeight);
    }

    ctx.restore();
  }

  private drawJarvisCore(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
    rotation: number,
    energy: number,
    t: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Layer 1: Deep ambient halo
    const glow = ctx.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius * 1.55);
    glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.22 + energy * 0.2})`);
    glow.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.07)`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Layer 2: Precision radar degree-tick ring (72 ticks)
    ctx.save();
    ctx.rotate(rotation * 0.6);
    const tickCount = 72;
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const innerR = radius * (isMajor ? 1.02 : 1.06);
      const outerR = radius * (isMajor ? 1.15 : 1.1);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${isMajor ? 0.8 : 0.3})`;
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
      ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      ctx.stroke();
    }
    ctx.restore();

    // Layer 3: Heavy armored outer bracket arcs
    ctx.save();
    ctx.rotate(-rotation * 0.9);
    ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.85)`;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.85)`;
    const arcSpans = [
      [0.15, 1.1],
      [1.75, 2.7],
      [3.3, 4.35],
      [4.9, 5.85]
    ];
    for (const [start, end] of arcSpans) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, start, end);
      ctx.stroke();
    }
    ctx.restore();

    // Layer 4: Radial audio-reactive equalizer ring
    ctx.save();
    ctx.rotate(rotation * 0.3);
    const bars = 64;
    const eqInner = radius * 0.72;
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2;
      const wave =
        Math.abs(Math.sin(i * 0.45 + t * 4)) * 0.55 +
        Math.abs(Math.cos(i * 0.25 - t * 2.5)) * 0.45;
      const len = radius * (0.04 + (0.07 + energy * 0.16) * wave);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.42 + wave * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * eqInner, Math.sin(a) * eqInner);
      ctx.lineTo(Math.cos(a) * (eqInner + len), Math.sin(a) * (eqInner + len));
      ctx.stroke();
    }
    ctx.restore();

    // Layer 5: Rotating geometric hexagon matrix + corner nodes
    ctx.save();
    ctx.rotate(rotation * 1.4);
    const hexR = radius * 0.58;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.5)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * hexR;
      const py = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 1)`;
    ctx.shadowBlur = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * hexR, Math.sin(a) * hexR, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Layer 6: Inner counter-rotating dashed reticle ring
    ctx.save();
    ctx.rotate(-rotation * 1.8);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.75)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8, 3, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Layer 7: Orbiting holographic particles
    for (let i = 0; i < 8; i++) {
      const orbitA = t * (0.9 + (i % 3) * 0.35) + (i * Math.PI) / 4;
      const orbitR = radius * (1.22 + Math.sin(t * 2 + i) * 0.06);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.5 + Math.sin(t * 3 + i) * 0.35})`;
      ctx.beginPath();
      ctx.arc(Math.cos(orbitA) * orbitR, Math.sin(orbitA) * orbitR, i % 2 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 8: Bright layered core plasma ring
    const coreR = radius * 0.28 + energy * 10;
    ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 1)`;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.9)`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
  private drawCoreLabel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    phase: JourneyPhase,
    energy: number,
    isAlert: boolean
  ): void {
    const rgb = isAlert
      ? this.RED_RGB
      : phase === 'LOCK' || phase === 'PHASE_1'
      ? this.BLUE_RGB
      : this.GOLD_RGB;

    const label = isAlert ? 'ALERT' : this.CORE_NAME;
    const subLabel =
      isAlert
        ? 'BREACH'
        : phase === 'LOCK'
        ? 'STANDBY'
        : phase === 'CELEBRATION'
        ? 'ONLINE'
        : 'SYNCING';

    ctx.save();
    ctx.translate(x, y);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle glowing main name
    const fontSize = Math.max(12, Math.round(radius * 0.14));
    ctx.font = `bold ${fontSize}px "Consolas", "Courier New", monospace`;
    ctx.shadowColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.95)`;
    ctx.shadowBlur = 10 + energy * 10;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.85 + energy * 0.15})`;
    ctx.fillText(label, 0, -4);

    // Tiny status line right underneath
    ctx.shadowBlur = 0;
    ctx.font = `${Math.max(8, Math.round(radius * 0.055))}px "Consolas", "Courier New", monospace`;
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.78)`;
    ctx.fillText(subLabel, 0, fontSize * 0.75);

    ctx.restore();
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('mousemove', this.mouseMoveHandler);
    window.removeEventListener('touchmove', this.touchMoveHandler);
    window.removeEventListener('jarvis-pulse', this.actionPulseHandler);
  }
}