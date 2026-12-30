import { Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  effect,
  inject } from '@angular/core';
  import * as THREE from 'three';
import gsap from 'gsap';
import { AudioService } from 'src/app/services/audio.service';
import { JourneyStateService } from 'src/app/services/journey-state.service';
import { JourneyPhase } from 'src/app/services/journey-state.service';

@Component({
  selector: 'app-wave-engine',
  templateUrl: './wave-engine.component.html',
  styleUrls: ['./wave-engine.component.scss']
})
export class WaveEngineComponent implements AfterViewInit, OnDestroy {
  @ViewChild('jarvisCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private audioService = inject(AudioService);
  private ctx!: CanvasRenderingContext2D;
  private animationId = 0;
  private time = 0;

  private width = 0;
  private height = 0;
  private cx = 0;
  private cy = 0;

  // Floating gold dust particles
  private particles: { angle: number; radius: number; speed: number; size: number; alpha: number }[] = [];

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.initParticles();
    this.onResize();
    window.addEventListener('resize', this.onResize);
    this.animate();
  }

  private initParticles(): void {
    this.particles = [];
    for (let i = 0; i < 90; i++) {
      this.particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 0.45 + Math.random() * 1.15,
        speed: (Math.random() - 0.5) * 0.004,
        size: 1 + Math.random() * 2,
        alpha: 0.2 + Math.random() * 0.7
      });
    }
  }

  private onResize = (): void => {
    const canvas = this.canvasRef.nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = this.width * dpr;
    canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cx = this.width / 2;
    this.cy = this.height / 2;
  };

  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);
    this.time += 0.015;

    const energy = this.audioService.getFrequencyEnergy();
    const baseRadius = Math.min(this.width, this.height) * 0.22;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Soft Ambient Outer Glow
    const bgGlow = ctx.createRadialGradient(this.cx, this.cy, baseRadius * 0.1, this.cx, this.cy, baseRadius * 2.2);
    bgGlow.addColorStop(0, `rgba(255, 195, 95, ${0.32 + energy * 0.25})`);
    bgGlow.addColorStop(0.35, `rgba(235, 140, 40, ${0.14 + energy * 0.1})`);
    bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Radiant Crosshair Axis Lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 190, 90, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.cx - baseRadius * 1.9, this.cy);
    ctx.lineTo(this.cx + baseRadius * 1.9, this.cy);
    ctx.moveTo(this.cx, this.cy - baseRadius * 1.9);
    ctx.lineTo(this.cx, this.cy + baseRadius * 1.9);
    ctx.stroke();
    ctx.restore();

    // 3. Outer Thin Ring with Radar Tick Marks
    this.drawTickRing(baseRadius * 1.38, 120, 6, 0.15, this.time * 0.08);
    this.drawTickRing(baseRadius * 0.92, 72, 9, 0.35, -this.time * 0.18);

    // 4. Segmented Rotating HUD Arcs
    this.drawHudArc(baseRadius * 1.18, 0.1, 1.3, 3, 'rgba(255, 200, 100, 0.75)', this.time * 0.35);
    this.drawHudArc(baseRadius * 1.18, 3.2, 4.4, 3, 'rgba(255, 180, 75, 0.65)', this.time * 0.35);
    this.drawHudArc(baseRadius * 0.72, 0.4, 2.2, 6, 'rgba(255, 210, 120, 0.85)', -this.time * 0.45);
    this.drawHudArc(baseRadius * 0.62, 3.5, 5.2, 2.5, 'rgba(255, 175, 70, 0.5)', this.time * 0.6);

    // 5. Outer Radial Audio Equalizer Bar Ring (Matches the star-like spikes)
    const barCount = 128;
    const eqRadius = baseRadius * 1.12;
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.shadowColor = 'rgba(255, 180, 60, 0.85)';
    ctx.shadowBlur = 10;

    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2;
      // 8 symmetric peaks around the circle like the Jarvis HUD
      const peakPattern = Math.pow(Math.abs(Math.cos(angle * 4)), 2.2);
      const waveRipple = Math.sin(angle * 16 - this.time * 3.5) * 0.5 + 0.5;
      const barLength =
        (baseRadius * 0.06) +
        peakPattern * (baseRadius * 0.32 + energy * baseRadius * 0.45) +
        waveRipple * (baseRadius * 0.08 + energy * baseRadius * 0.25);

      const x1 = Math.cos(angle) * eqRadius;
      const y1 = Math.sin(angle) * eqRadius;
      const x2 = Math.cos(angle) * (eqRadius + barLength);
      const y2 = Math.sin(angle) * (eqRadius + barLength);

      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 205, 110, 0.9)' : 'rgba(245, 160, 50, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Bright Glowing Central Core
    const coreScale = baseRadius * (0.28 + energy * 0.18 + Math.sin(this.time * 2.5) * 0.02);
    const coreGrad = ctx.createRadialGradient(this.cx, this.cy, 0, this.cx, this.cy, coreScale * 1.8);
    coreGrad.addColorStop(0, 'rgba(255, 255, 240, 1)');
    coreGrad.addColorStop(0.28, 'rgba(255, 215, 120, 0.95)');
    coreGrad.addColorStop(0.65, 'rgba(240, 145, 35, 0.45)');
    coreGrad.addColorStop(1, 'rgba(240, 145, 35, 0)');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, coreScale * 1.8, 0, Math.PI * 2);
    ctx.fill();

    // 7. Inner Burst Rays
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(this.time * 0.25);
    const rays = 64;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const r1 = coreScale * 0.85;
      const r2 = r1 + (Math.sin(i * 3 + this.time * 4) * 0.5 + 0.5) * (baseRadius * 0.24 + energy * 30);
      ctx.strokeStyle = 'rgba(255, 225, 150, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // 8. Orbiting Gold Dust Particles
    for (const p of this.particles) {
      p.angle += p.speed * (1 + energy * 3);
      const px = this.cx + Math.cos(p.angle) * (baseRadius * p.radius);
      const py = this.cy + Math.sin(p.angle) * (baseRadius * p.radius);
      ctx.fillStyle = `rgba(255, 200, 110, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  private drawTickRing(radius: number, count: number, length: number, alpha: number, rotation: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(255, 195, 95, ${alpha})`;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const tickLen = i % 5 === 0 ? length * 1.6 : length;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius - tickLen / 2), Math.sin(a) * (radius - tickLen / 2));
      ctx.lineTo(Math.cos(a) * (radius + tickLen / 2), Math.sin(a) * (radius + tickLen / 2));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHudArc(radius: number, start: number, end: number, lineWidth: number, color: string, rotation: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(rotation);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();
    ctx.restore();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationId);
    window.removeEventListener('resize', this.onResize);
  }
}
