import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AudioService {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;

  private audioElement: HTMLAudioElement | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private voiceAudio: HTMLAudioElement | null = null;

  private isPlaying = false;
  private isSpeaking = false;

  /**
   * Initializes the background ambient audio and Web Audio analyser.
   */
  initAudio(): void {
    
  }

  /**
   * Plays background ambient music.
   */
  async play(): Promise<void> {
    if (!this.audioElement) {
      this.audioElement = new Audio('assets/memories/awara.mp3');
      this.audioElement.loop = true;
      this.audioElement.preload = 'auto';
    }

    await this.audioElement.play();
    this.isPlaying = true;
  }

  /**
   * Pauses background ambient music.
   */
  pause(): void {
    this.audioElement?.pause();
    this.isPlaying = false;
  }

  /**
   * Toggles background ambient music on/off.
   */
  async togglePlay(): Promise<boolean> {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
    return this.isPlaying;
  }

  /**
   * Speaks text using ElevenLabs via /api/tts (Vercel serverless function).
   * Falls back to browser Web Speech API if /api/tts is unavailable locally.
   */
  async speak(text: string): Promise<void> {
    this.stopSpeaking();

    const cleanText = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
    if (!cleanText) return;

    // On localhost (ng serve), skip /api/tts and speak immediately
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      this.speakFallback(cleanText);
      return;
    }

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText })
      });

      if (!response.ok) {
        throw new Error(`TTS API responded with ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      this.voiceAudio = new Audio(url);
      this.voiceAudio.onplay = () => { this.isSpeaking = true; };
      this.voiceAudio.onended = () => {
        this.isSpeaking = false;
        URL.revokeObjectURL(url);
      };
      this.voiceAudio.onerror = () => {
        this.isSpeaking = false;
        URL.revokeObjectURL(url);
      };

      await this.voiceAudio.play();
    } catch (err) {
      console.warn('ElevenLabs TTS unavailable, falling back to browser voice:', err);
      this.speakFallback(cleanText);
    }
  }

  /**
   * Optional: Play a pre-generated MP3 file directly from src/assets/.
   */
  playVoiceFile(path: string): void {
    this.stopSpeaking();

    this.voiceAudio = new Audio(path);
    this.voiceAudio.onplay = () => { this.isSpeaking = true; };
    this.voiceAudio.onended = () => { this.isSpeaking = false; };
    this.voiceAudio.onerror = () => { this.isSpeaking = false; };

    this.voiceAudio.play().catch(err => {
      console.warn('Voice file play failed:', err);
      this.isSpeaking = false;
    });
  }

  /**
   * Stops any active AI voice playback (ElevenLabs, MP3, or browser speech).
   */
  stopSpeaking(): void {
    if (this.voiceAudio) {
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
      this.voiceAudio = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    this.isSpeaking = false;
  }

  /**
   * Returns normalized audio energy (0.0 - 1.0) to drive the Jarvis HUD canvas.
   */
  getFrequencyEnergy(): number {
    if (this.isSpeaking) {
      return 0.45 + Math.sin(performance.now() * 0.015) * 0.25 + Math.random() * 0.15;
    }

    if (!this.analyser || !this.dataArray || !this.isPlaying) {
      return 0;
    }

    this.analyser.getByteFrequencyData(this.dataArray as Uint8Array);

    let sum = 0;
    const sampleSize = Math.min(32, this.dataArray.length);
    for (let i = 0; i < sampleSize; i++) {
      sum += this.dataArray[i];
    }

    return sum / (sampleSize * 255);
  }

  /**
   * Built-in browser TTS fallback when running locally without Vercel serverless.
   */
  private speakFallback(cleanText: string): void {
    if (!('speechSynthesis' in window)) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.96;
    utterance.pitch = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(v => v.lang.startsWith('en') && /natural|google|samantha|aria|david/i.test(v.name)) ||
      voices.find(v => v.lang.startsWith('en'));

    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => { this.isSpeaking = true; };
    utterance.onend = () => { this.isSpeaking = false; };
    utterance.onerror = () => { this.isSpeaking = false; };

    window.speechSynthesis.speak(utterance);
  }
}