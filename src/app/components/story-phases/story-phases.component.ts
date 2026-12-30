import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewChecked,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef

} from '@angular/core';
import { JourneyStateService, JourneyPhase } from 'src/app/services/journey-state.service';
import { AudioService } from 'src/app/services/audio.service';
import { MemoryUniverseComponent } from '../memory-universe/memory-universe.component';
import {
  CinematicMemoryGalleryComponent,
  MemoryGalleryItem
} from '../cinematic-memory-gallery/cinematic-memory-gallery.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ChatMessage {
  id: number;
  sender: 'karthik' | 'manju';
  text: string;
  time: string;
  liked?: boolean;
  suggestedAnswer?: string;
  image?: string;
}

@Component({
  selector: 'app-story-phases',
  templateUrl: './story-phases.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./story-phases.component.scss']
})
export class StoryPhasesComponent implements  OnDestroy {
  @ViewChild('chatBody') private chatBody!: ElementRef<HTMLDivElement>;
  private journeyState = inject(JourneyStateService);
  private audioService = inject(AudioService);
  activeGalleryMemoryId: number | null = 101;
  private cdr = inject(ChangeDetectorRef);
  get galleryMemories(): MemoryGalleryItem[] {

    const phases: JourneyPhase[] = [
      'PHASE_1',
      'PHASE_2',
      'PHASE_3'
    ];

    return phases.flatMap(phase => {

      const memories = this.phaseScripts[phase] ?? [];

      return memories
        .filter(memory => !!memory.image)
        .map(memory => ({

          id: memory.id,

          title: `MEMORY ${String(memory.id).slice(-2)}`,

          subtitle: phase.replace('_', ' '),

          image: memory.image!,

          phase: phase as MemoryGalleryItem['phase']

        }));

    });
  }
  onGalleryMemorySelected(memory: MemoryGalleryItem): void {
     console.log('Selected memory:', memory);
    // Update current phase
    this.journeyState.currentPhase.set(memory.phase);

    // Load selected phase
    this.loadedPhase = memory.phase;

    this.clearTimers();

    this.activeScript =
      this.phaseScripts[memory.phase] ?? [];

    // Find selected memory
    const selectedIndex = this.activeScript.findIndex(
      item => item.id === memory.id
    );

    if (selectedIndex === -1) return;

    // Display selected memory
    this.messages = [
      { ...this.activeScript[selectedIndex] }
    ];

    // Continue from the next memory
    this.nextIndex = selectedIndex + 1;

    this.activeGalleryMemoryId = memory.id;

    this.isTyping = false;

    this.cdr.markForCheck();
    this.scrollToLatest();

    // Narrate selected memory
    this.audioService.speak(
      this.messages[0].text
    );
  }

  headerName = 'MANJU // 2027';
  headerStatus = 'Active now';
  isTyping = false;
  isMinimized = false;
  draftText = '';

  private readonly phaseScripts: Record<string, ChatMessage[]> = {
    PHASE_1: [
      {
        id: 101,
        sender: 'karthik',
        text: 'Memory 01: Tiny toddler sitting on the hood of a vintage Ambassador car. Question: Was she the designated hood ornament, or did she already own that vehicle?',
        time: '11:50 PM',
        image: 'assets/memories/childhood-car.jpg',
        suggestedAnswer: 'Definitely owner vibes from Day 1! 😎'
      },
      {
        id: 102,
        sender: 'karthik',
        text: 'Memory 02: Toddler holding a tiny blue toy car. Did she teach you to hold out for a CAR, or was this her first driver’s license?',
        time: '11:51 PM',
        image: 'assets/memories/childhood-toycar.png',
        suggestedAnswer: 'First car! BMW upgrade pending.'
      },
      {
        id: 103,
        sender: 'karthik',
        text: 'Memory 03: Childhood birthday with Dad, balloons, and cake. Who actually ate more cake here—her or the guests?',
        time: '11:51 PM',
        image: 'assets/memories/childhood-birthday.jpg',
        suggestedAnswer: 'She definitely claimed 90% of that frosting! 🎂'
      },
      {
        id: 104,
        sender: 'karthik',
        text: 'Memory 04: Yellow outfit, orange flowers, and a giant teddy bear. Question: Who won this staring contest—her or the bear?',
        time: '11:52 PM',
        image: 'assets/memories/childhood-teddy.png',
        suggestedAnswer: 'The bear didn’t stand a chance. 🧸'
      },
      {
        id: 105,
        sender: 'karthik',
        text: 'Memory 05: Not every college memory made it into the photo archive. Which library moment still makes you smile?',
        time: '11:53 PM',
        suggestedAnswer: 'The study plan did not stand a chance! 😄'
      },
      {
        id: 106,
        sender: 'karthik',
        text: 'Memory 06: Some campus days are better remembered than photographed. What was the best distraction between classes?',
        time: '11:53 PM',
        suggestedAnswer: 'A quick break turned into a whole adventure!'
      },
      {
        id: 107,
        sender: 'karthik',
        text: 'Memory 07: One of those little college moments that still makes you smile. What would you name this chapter?',
        time: '11:54 PM',
        suggestedAnswer: 'The best memories were never in the syllabus! 🎓'
      },
      {
        id: 108,
        sender: 'karthik',
        text: 'Memory 08: Leaning on the white cafe counter in blue puff sleeves. Was she enjoying the cafe vibe, or waiting for food that took 45 minutes?',
        time: '11:54 PM',
        image: 'assets/memories/cafe-blue.png',
        suggestedAnswer: 'Definitely waiting for snacks! 🍟'
      }
    ],
    PHASE_2: [
      {
        id: 201,
        sender: 'karthik',
        text: 'Memory 09: A relaxed portrait in a rose-pink dress. Is this a candid, or did she tell everyone, "Don’t move, take the photo now"?',
        time: '11:55 PM',
        image: 'assets/memories/balcony-black.jpg',
        suggestedAnswer: 'The camera was ready when she was! 🌸'
      },
      {
        id: 202,
        sender: 'karthik',
        text: 'Memory 10: Smiling in green among the palms. Was this a candid, or did she plan the perfect pose?',
        time: '11:55 PM',
        image: 'assets/memories/balcony-green.jpg',
        suggestedAnswer: 'She knew the palms made the perfect backdrop! 🌿'
      },
      {
        id: 203,
        sender: 'karthik',
        text: 'Memory 11: A bright garden portrait with a tropical backdrop. Was she contemplating life’s deep mysteries, or planning the next photo?',
        time: '11:56 PM',
        image: 'assets/memories/beach-sunset.png',
        suggestedAnswer: 'A great backdrop and a natural smile! 🌿'
      },
      {
        id: 204,
        sender: 'karthik',
        text: 'Memory 12: A collage of traditional looks and beautiful curls. Which pose was her favorite?',
        time: '11:56 PM',
        image: 'assets/memories/curls-back.jpg',
        suggestedAnswer: 'Every look deserves its own frame! ✨'
      },
      {
        id: 205,
        sender: 'karthik',
        text: 'Memory 13: College lanyard and a bouquet of red roses. Who gave her the bouquet—and did she threaten to use it as a weapon?',
        time: '11:57 PM',
        image: 'assets/memories/college-roses.png',
        suggestedAnswer: 'A friendly bouquet, but the threat was implied! 💐'
      },
      {
        id: 206,
        sender: 'karthik',
        text: 'Memory 14: A graceful full-length portrait in traditional attire. Did she pose naturally, or hold still for the perfect shot?',
        time: '11:57 PM',
        image: 'assets/memories/festive-stairs.png',
        suggestedAnswer: 'Effortless grace, and camera-ready as always! 💃'
      }
    ],
    PHASE_3: [
      {
        id: 301,
        sender: 'karthik',
        text: 'Memory 15: A collage of traditional looks in green and cream. Which look feels most like her?',
        time: '11:58 PM',
        image: 'assets/memories/festive-green.jpg',
        suggestedAnswer: 'Royal traditional posture unlocked.'
      },
      {
        id: 302,
        sender: 'karthik',
        text: 'Memory 16: Traditional collage of smiles and hair jewelry. How many times did she make the photographer take these to get the perfect angle?',
        time: '11:58 PM',
        image: 'assets/memories/festive-collage.jpg',
        suggestedAnswer: 'Fifty shots minimum, worth every frame!'
      },
      {
        id: 303,
        sender: 'karthik',
        text: 'Memory 17: Standing side-by-side beneath the "WINNERS" sign. Who got the height check right, and who stole the spotlight?',
        time: '11:59 PM',
        image: 'assets/memories/together-winners.jpg',
        suggestedAnswer: 'Manju got the height, but she ran the show! 🏆'
      },
      {
        id: 304,
        sender: 'karthik',
        text: 'Memory 18: One last garden portrait to close the memory collection. Ready to carry these moments into 2027?',
        time: '11:59 PM',
        image: 'assets/memories/ghibli-capsule.jpg',
        suggestedAnswer: 'Yes—save the best moments for 2027! ✨'
      }
    ]
  };

  private readonly autoReplies: string[] = [
    'Logged into the 2027 time capsule! That journey took real grit. ✨',
    'Saved. Real friendships like yours are rare—hold onto that.',
    'Noted! Future Manju is going to laugh reading that.',
    'Locked in. Let’s see what the next memory holds!'
  ];
  private replyIndex = 0;

  messages: ChatMessage[] = [];
  private activeScript: ChatMessage[] = [];
  private nextIndex = 0;
  private loadedPhase: JourneyPhase | null = null;
  private shouldScroll = false;

  private storyTimer: ReturnType<typeof setTimeout> | null = null;
  private replyTimer: ReturnType<typeof setTimeout> | null = null;
  private audioCtx: AudioContext | null = null;

  constructor() {
    this.loadScriptForPhase(this.journeyState.currentPhase());
  }

  get hasMoreStory(): boolean {
    return this.nextIndex < this.activeScript.length;
  }

  get currentPhaseLabel(): string {
    return this.journeyState.currentPhase();
  }

  get nextPhaseLabel(): string {
    const phase = this.journeyState.currentPhase();
    if (phase === 'PHASE_1') return 'Enter Phase 2';
    if (phase === 'PHASE_2') return 'Enter Phase 3';
    return 'Open Celebration';
  }

  get currentHint(): string | null {
    const lastMsg = this.messages[this.messages.length - 1];
    if (lastMsg && lastMsg.sender === 'karthik' && lastMsg.suggestedAnswer) {
      return lastMsg.suggestedAnswer;
    }
    return null;
  }

  private scrollToLatest(): void {
  requestAnimationFrame(() => {
    const el = this.chatBody?.nativeElement;

    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });
}

  private loadScriptForPhase(phase: JourneyPhase): void {
    if (this.loadedPhase === phase) return;
    this.loadedPhase = phase;
    this.clearTimers();

    const script = this.phaseScripts[phase] ?? this.phaseScripts['PHASE_1'];
    this.activeScript = script;
    this.messages = script.length > 0 ? [{ ...script[0] }] : [];
    this.nextIndex = 1;
    this.isTyping = false;
    this.shouldScroll = true;
    this.activeGalleryMemoryId = this.messages[0]?.id ?? null;

    if (this.messages[0]?.sender === 'karthik') {
      this.audioService.speak(this.messages[0].text);
    }
  }

  nextMessage(): void {
    if (this.isTyping || !this.hasMoreStory) return;

    this.isTyping = true;
    this.shouldScroll = true;

    if (this.storyTimer) clearTimeout(this.storyTimer);
    this.storyTimer = setTimeout(() => {
      const msg = this.activeScript[this.nextIndex++];
      if (msg) {
        this.messages.push({ ...msg });
        this.playMessagePop(msg.sender === 'karthik' ? 680 : 540);
        this.pulseHud(msg.sender === 'karthik' ? 'blue' : 'gold');
        if (msg.sender === 'karthik') {
          this.audioService.speak(msg.text);
        }
      }
      if (msg.image) {
        this.activeGalleryMemoryId = msg.id;
      }
      this.storyTimer = null;
      this.isTyping = this.replyTimer !== null;
      this.shouldScroll = true;
    }, 650);
  }

  useSuggestedAnswer(): void {
    if (!this.currentHint) return;
    this.draftText = this.currentHint;
    this.sendMessage();
  }

  sendMessage(): void {
    const text = this.draftText.trim();
    if (!text) return;

    this.messages.push({
      id: Date.now(),
      sender: 'manju',
      text,
      time: this.getFormattedTime()
    });

    this.draftText = '';
    this.shouldScroll = true;
    this.playMessagePop(540);
    this.pulseHud('gold');

    this.isTyping = true;
    if (this.replyTimer) clearTimeout(this.replyTimer);
    this.replyTimer = setTimeout(() => {
      const replyText = this.autoReplies[this.replyIndex % this.autoReplies.length];
      this.replyIndex++;
      this.messages.push({
        id: Date.now() + 1,
        sender: 'karthik',
        text: replyText,
        time: this.getFormattedTime()
      });
      this.replyTimer = null;
      this.isTyping = this.storyTimer !== null;
      this.shouldScroll = true;
      this.playMessagePop(680);
      this.pulseHud('blue');
      this.audioService.speak(replyText);
    }, 850);
  }

  toggleLike(msg: ChatMessage): void {
    msg.liked = !msg.liked;
    if (msg.liked) {
      this.playMessagePop(820);
    }
  }

  toggleMinimize(): void {
    this.isMinimized = !this.isMinimized;
    this.playMessagePop(this.isMinimized ? 460 : 680);
    if (!this.isMinimized) {
      this.shouldScroll = true;
    }
  }

  isLastOutgoingSeen(index: number): boolean {
    const msg = this.messages[index];
    if (msg.sender !== 'manju') return false;

    const hasNewerMessage = index < this.messages.length - 1;
    if (!hasNewerMessage) return false;

    for (let i = index + 1; i < this.messages.length; i++) {
      if (this.messages[i].sender === 'manju') return false;
    }
    return true;
  }

  continueToNextPhase(): void {
    const current: JourneyPhase = this.journeyState.currentPhase();
    let next: JourneyPhase = 'CELEBRATION';

    if (current === 'LOCK' || current === 'PHASE_1') next = 'PHASE_2';
    else if (current === 'PHASE_2') next = 'PHASE_3';
    else if (current === 'PHASE_3') next = 'CELEBRATION';

    this.pulseHud('gold');
    this.journeyState.currentPhase.set(next);

    if (next !== 'CELEBRATION') {
      this.loadScriptForPhase(next);
    }
  }

  private pulseHud(color: 'blue' | 'gold' | 'red'): void {
    window.dispatchEvent(new CustomEvent('jarvis-pulse', { detail: { color } }));
  }

  private getFormattedTime(): string {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private playMessagePop(freq: number): void {
    try {
      if (!this.audioCtx) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctx) this.audioCtx = new Ctx();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.06);

      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore audio block before gesture
    }
  }

  private clearTimers(): void {
    if (this.storyTimer) {
      clearTimeout(this.storyTimer);
      this.storyTimer = null;
    }
    if (this.replyTimer) {
      clearTimeout(this.replyTimer);
      this.replyTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearTimers();
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => { });
    }
  }
}