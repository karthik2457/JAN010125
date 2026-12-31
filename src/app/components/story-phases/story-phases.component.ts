
import {
  Component,
  ElementRef,
  ViewChild,
  OnDestroy,
  AfterViewInit,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';

import {
  JourneyStateService,
  JourneyPhase
} from 'src/app/services/journey-state.service';

import { AudioService } from 'src/app/services/audio.service';

import {
  MemoryGalleryItem
} from '../cinematic-memory-gallery/cinematic-memory-gallery.component';

export interface ChatMessage {
  id: number;
  sender: 'karthik' | 'manju';
  text: string;
  time: string;
  image?: string;
  liked?: boolean;
}

type StoryPhase = 'PHASE_1' | 'PHASE_2' | 'PHASE_3';

interface QuestionAnswer {
  question: ChatMessage;
  answer: ChatMessage | null;
}

interface PhaseSummary {
  phase: StoryPhase;
  title: string;
  items: QuestionAnswer[];
}

@Component({
  selector: 'app-story-phases',
  templateUrl: './story-phases.component.html',
  styleUrls: ['./story-phases.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoryPhasesComponent implements AfterViewInit, OnDestroy {

  @ViewChild('chatBody')
  private chatBody?: ElementRef<HTMLDivElement>;

  private readonly journeyState = inject(JourneyStateService);
  private readonly audioService = inject(AudioService);
  private readonly cdr = inject(ChangeDetectorRef);

  // --------------------------------------------------
  // UI STATE
  // --------------------------------------------------

  headerName = 'MANJU NAMANA // BINGO';
  headerStatus = 'A journey worth remembering';

  isTyping = false;
  isMinimized = false;
  isSummaryVisible = false;
  isFinalSummaryVisible = false;
  isCelebrationReady = false;

  draftText = '';

  activeGalleryMemoryId: number | null = 101;

  messages: ChatMessage[] = [];

  private activeScript: ChatMessage[] = [];
  private nextIndex = 0;
  private loadedPhase: JourneyPhase | null = null;

  private storyTimer: ReturnType<typeof setTimeout> | null = null;
  private replyTimer: ReturnType<typeof setTimeout> | null = null;

  private audioCtx: AudioContext | null = null;
  private viewReady = false;

  // --------------------------------------------------
  // PERMANENT CONVERSATION STORAGE
  // --------------------------------------------------
  // Every phase has its own conversation archive.
  // Answers are stored exactly as Manju types them.

  private readonly phaseConversations: Record<StoryPhase, ChatMessage[]> = {
    PHASE_1: [],
    PHASE_2: [],
    PHASE_3: []
  };

  private readonly storyPhases: StoryPhase[] = [
    'PHASE_1',
    'PHASE_2',
    'PHASE_3'
  ];

  // --------------------------------------------------
  // MEMORY QUESTIONS
  // Original questions preserved without changes.
  // --------------------------------------------------

  private readonly phaseScripts: Record<StoryPhase, ChatMessage[]> = {

    PHASE_1: [
      {
        id: 101,
        sender: 'karthik',
        text: 'Memory 01: ముందున్న జెండాను చూస్తే వీఐపీ కారులా ఉంది! కానీ బానెట్ మీద కూర్చున్న ఈ చిన్నారి ఫోజు చూస్తే... అసలు ఆ కారు ఓనర్ ఆమేనేమో అనిపిస్తుంది, నిజమేనా?',
        time: '11:50 PM',
        image: 'assets/memories/childhood-car.jpg'
      },
      {
        id: 102,
        sender: 'karthik',
        text: 'Memory 02: చేతిలో బొమ్మ కారు పట్టుకుని అంత సీరియస్‌గా చూస్తుంది... ఇంతకీ దానికి డ్రైవింగ్ లైసెన్స్ అడిగారా ఏంటి?',
        time: '11:51 PM',
        image: 'assets/memories/childhood-toycar.png'
      },
      {
        id: 103,
        sender: 'karthik',
        text: 'Memory 03: నేను 4 ఫిబ్రవరి, నువ్వు 21 మార్చి... మధ్యలో 45 రోజుల గ్యాప్! ఇంతకీ, ఈ 45 రోజుల జూనియర్ నాకు గౌరవం ఇస్తుందా? లేక కేక్ అంతా తనే తినేస్తుందా?',
        time: '11:51 PM',
        image: 'assets/memories/cakewithcutey.png'
      },
      {
        id: 104,
        sender: 'karthik',
        text: 'Memory 04: డ్రెస్ కలర్ మ్యాచింగ్, పక్కన ఎల్లో టెడ్డీ... కానీ ఆ ఎక్స్‌ప్రెషన్ చూస్తుంటే, ఫోటోగ్రాఫర్ ఏదైనా స్వీట్ ఇస్తానని చెప్పి మోసం చేశాడేమో అనిపిస్తుంది, నిజమేనా?',
        time: '11:52 PM',
        image: 'assets/memories/childhood-teddy.png'
      }
    ],

    PHASE_2: [
      {
        id: 201,
        sender: 'karthik',
        text: 'Memory 05: మనం కలవక ముందు తీసిన ఫోటో ఇది... చూస్తేనే అర్థమవుతుంది, అప్పట్లో నువ్వు ఎంత ప్రశాంతంగా ఉన్నావో! ఆ ప్రశాంతత ఇంకా ఉందా లేక అప్పుడే అయిపోయిందా?',
        time: '11:55 PM',
        image: 'assets/memories/phase2.1.png'
      },
      {
        id: 202,
        sender: 'karthik',
        text: 'Memory 06: గోడ మీద అలా స్టైల్‌గా కూర్చున్నావు సరే... ఒకవేళ అటుగా కోతులు వస్తే ఫ్రెండ్షిప్ చేస్తావా, లేక పోటీ పడతావా?',
        time: '11:55 PM',
        image: 'assets/memories/phase2.2.png'
      },
      {
        id: 203,
        sender: 'karthik',
        text: 'Memory 07: ఆ టేబుల్ మీద అలా చేతులు పెట్టి స్మైల్ ఇస్తున్నావు... ఇంతకీ అక్కడ కస్టమర్‌వా, లేక "హలో, మీ ఆర్డర్ చెప్పండి" అనడానికి కొత్తగా జాయిన్ అయ్యావా?',
        time: '11:56 PM',
        image: 'assets/memories/phase2.3.png'
      },
      {
        id: 204,
        sender: 'karthik',
        text: 'Memory 08: మెడలో ఐడీ కార్డు పెట్టుకుని మరీ రెడ్ రోజెస్ బొకే పట్టుకున్నావు... ఎంత చదువుకునే పిల్ల అయినా సరే, ఈ స్మైల్ చూస్తుంటే క్లాస్ బంక్ కొట్టి ఎవరికైనా ప్రపోజ్ చేయడానికి వెళ్తున్నట్టు ఉంది, నిజమేనా?',
        time: '11:56 PM',
        image: 'assets/memories/phase2.4.png'
      }
    ],

    PHASE_3: [
      {
        id: 301,
        sender: 'karthik',
        text: 'Memory 09: ఎన్నిసార్లు అడిగినా పంపని పిక్, ఒక random డే ఇలా సర్‌ప్రైజ్‌గా పంపావ్... ఇంతకీ ఆ రోజు ఏమైనా స్పెషల్ అకేషనా, లేక నన్ను భయపెట్టడానికి ఇలా రెడీ అయ్యావా? Anyway, ఈ ఫోటో చూస్తుంటే, నువ్వు నిజంగా చాలా బ్యూటిఫుల్‌గా ఉన్నావ్!',
        time: '11:58 PM',
        image: 'assets/memories/Phase3.1.png'
      },
      {
        id: 302,
        sender: 'karthik',
        text: 'Memory 10: ఇదేనా మన ఫస్ట్ మీట్ ఫోటో? ఇంతకీ అక్కడ మనం సరదాగా కలవడానికి నిలబడ్డామా... లేక ప్రిన్సిపల్ ఆఫీస్ ముందు పనిష్మెంట్ కోసం "అటెన్షన్"లో నిలబడ్డామా?',
        time: '11:58 PM',
        image: 'assets/memories/heightmatters.png'
      },
      {
        id: 303,
        sender: 'karthik',
        text: 'Memory 11: కొత్త సంవత్సరం అనగానే ఏవో రెజల్యూషన్స్ తీసుకుంటారు... మరి ఈ పోస్టర్‌లో ఇంత ఫుల్‌గా రెడీ అయ్యి నిలబడ్డావు, ఈ ఏడాది అయినా టైమ్‌కి లేవడం, గోల తగ్గించడం లాంటివి ఏమైనా ప్లాన్ చేశావా?',
        time: '11:59 PM',
        image: 'assets/memories/phase3.3.png'
      }
    ]
  };

  // --------------------------------------------------
  // GALLERY
  // --------------------------------------------------

  get galleryMemories(): MemoryGalleryItem[] {

    return this.storyPhases.flatMap(phase => {

      const memories = this.phaseScripts[phase];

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

  // --------------------------------------------------
  // GETTERS
  // --------------------------------------------------

  get currentPhaseLabel(): string {
    return this.journeyState.currentPhase();
  }

  get hasMoreStory(): boolean {
    return this.nextIndex < this.activeScript.length;
  }

  get answeredCount(): number {
    return this.messages.filter(
      message => message.sender === 'manju'
    ).length;
  }

  get questionCount(): number {
    return this.messages.filter(
      message => message.sender === 'karthik' && !!message.image
    ).length;
  }

  get conversationSummary(): ChatMessage[] {
    return this.messages;
  }

  get nextPhaseLabel(): string {

    const phase = this.journeyState.currentPhase();

    if (phase === 'PHASE_1') return 'Continue to Phase 2';

    if (phase === 'PHASE_2') return 'Continue to Phase 3';

    return 'View Final Summary';

  }

  // --------------------------------------------------
  // FINAL SUMMARY DATA
  // All 11 questions and original typed answers.
  // --------------------------------------------------

  get finalSummarySections(): PhaseSummary[] {

    return this.storyPhases.map(phase => {

      const conversation = this.phaseConversations[phase];

      const items: QuestionAnswer[] = [];

      for (const question of this.phaseScripts[phase]) {

        const answer = conversation.find(
          message =>
            message.sender === 'manju' &&
            message.id === question.id + 1000
        );

        items.push({
          question,
          answer: answer ?? null
        });

      }

      return {
        phase,
        title: this.getPhaseTitle(phase),
        items
      };

    });

  }

  get totalSavedAnswers(): number {

    return this.storyPhases.reduce(
      (total, phase) =>
        total +
        this.phaseConversations[phase].filter(
          message => message.sender === 'manju'
        ).length,
      0
    );

  }

  get totalSavedQuestions(): number {
    return this.storyPhases.reduce(
      (total, phase) => total + this.phaseScripts[phase].length,
      0
    );
  }

  private getPhaseTitle(phase: StoryPhase): string {

    if (phase === 'PHASE_1') return 'Phase 1 — Childhood Memories';

    if (phase === 'PHASE_2') return 'Phase 2 — Before & Beyond';

    return 'Phase 3 — Our Special Memories';

  }

  // --------------------------------------------------
  // INITIALIZATION
  // --------------------------------------------------

  constructor() {

    this.loadScriptForPhase(
      this.journeyState.currentPhase()
    );

  }

  ngAfterViewInit(): void {

    this.viewReady = true;

    this.scrollToLatest();

  }

  // --------------------------------------------------
  // TRACK BY
  // --------------------------------------------------

  trackMessage(index: number, message: ChatMessage): number {
    return message.id;
  }

  // --------------------------------------------------
  // LOAD PHASE
  // --------------------------------------------------

  private loadScriptForPhase(phase: JourneyPhase): void {

    if (
      phase !== 'PHASE_1' &&
      phase !== 'PHASE_2' &&
      phase !== 'PHASE_3'
    ) {
      return;
    }

    if (this.loadedPhase === phase) return;

    this.clearTimers();

    this.loadedPhase = phase;

    this.activeScript = this.phaseScripts[phase];

    // Restore previously saved conversation if available.
    this.messages = [
      ...this.phaseConversations[phase]
    ];

    // Count questions already displayed.
    this.nextIndex = this.messages.filter(
      message => message.sender === 'karthik'
    ).length;

    this.isTyping = false;
    this.isSummaryVisible = false;
    this.isFinalSummaryVisible = false;
    this.isCelebrationReady = false;

    this.activeGalleryMemoryId = null;

    this.cdr.markForCheck();

    if (this.nextIndex >= this.activeScript.length) {

      this.finishPhase();

    } else if (this.messages.length === 0) {

      this.showNextQuestion();

    } else {

      this.scrollToLatest();

    }

  }

  // --------------------------------------------------
  // SHOW NEXT QUESTION
  // --------------------------------------------------

  private showNextQuestion(): void {

    if (this.nextIndex >= this.activeScript.length) {

      this.finishPhase();

      return;
    }

    const question = this.activeScript[this.nextIndex];

    this.nextIndex++;

    this.messages = [
      ...this.messages,
      { ...question }
    ];

    this.saveCurrentPhaseConversation();

    this.activeGalleryMemoryId = question.id;

    this.audioService.speak(question.text);

    this.cdr.markForCheck();

    this.scrollToLatest();

  }

  // --------------------------------------------------
  // SAVE CURRENT PHASE
  // --------------------------------------------------

  private saveCurrentPhaseConversation(): void {

    const phase = this.loadedPhase;

    if (
      phase === 'PHASE_1' ||
      phase === 'PHASE_2' ||
      phase === 'PHASE_3'
    ) {

      this.phaseConversations[phase] = [
        ...this.messages
      ];

    }

  }

  // --------------------------------------------------
  // MANJU ANSWERS MANUALLY
  // --------------------------------------------------

  sendMessage(): void {

    // Use trim only to check whether the input is empty.
    // Save the original text without modifying the answer.
    const originalText = this.draftText;

    if (
      !originalText.trim() ||
      this.isTyping ||
      this.isSummaryVisible ||
      this.isFinalSummaryVisible
    ) {
      return;
    }

    const lastMessage = this.messages[this.messages.length - 1];

    if (!lastMessage || lastMessage.sender !== 'karthik') {
      return;
    }

    const answer: ChatMessage = {

      // Unique answer ID associated with its question.
      id: lastMessage.id + 1000,

      sender: 'manju',

      // Exact text entered by Manju.
      text: originalText,

      time: this.getFormattedTime()

    };

    this.messages = [
      ...this.messages,
      answer
    ];

    // Save immediately so the answer is never lost
    // when moving to the next phase.
    this.saveCurrentPhaseConversation();

    this.draftText = '';

    this.playMessagePop(540);

    this.pulseHud('gold');

    this.cdr.markForCheck();

    this.scrollToLatest();

    this.isTyping = true;

    this.cdr.markForCheck();

    this.replyTimer = setTimeout(() => {

      this.replyTimer = null;

      this.isTyping = false;

      this.showNextQuestion();

      this.cdr.markForCheck();

    }, 900);

  }

  // --------------------------------------------------
  // PHASE COMPLETION
  // --------------------------------------------------

  private finishPhase(): void {

    this.isTyping = false;

    this.isSummaryVisible = true;

    this.saveCurrentPhaseConversation();

    this.cdr.markForCheck();

    this.scrollToLatest();

  }

  // --------------------------------------------------
  // GALLERY SELECTION
  // --------------------------------------------------

  onGalleryMemorySelected(memory: MemoryGalleryItem): void {

    if (
      memory.phase !== 'PHASE_1' &&
      memory.phase !== 'PHASE_2' &&
      memory.phase !== 'PHASE_3'
    ) {
      return;
    }

    this.clearTimers();

    this.journeyState.currentPhase.set(memory.phase);

    this.loadedPhase = memory.phase;

    this.activeScript = this.phaseScripts[memory.phase];

    const selectedIndex = this.activeScript.findIndex(
      item => item.id === memory.id
    );

    if (selectedIndex === -1) return;

    // Restore the complete saved conversation.
    // Do not erase previous questions or answers.
    this.messages = [
      ...this.phaseConversations[memory.phase]
    ];

    this.nextIndex = this.messages.filter(
      message => message.sender === 'karthik'
    ).length;

    this.activeGalleryMemoryId = memory.id;

    this.isTyping = false;

    this.isFinalSummaryVisible = false;

    this.isSummaryVisible =
      this.nextIndex >= this.activeScript.length;

    this.cdr.markForCheck();

    this.scrollToLatest();

    this.audioService.speak(
      this.activeScript[selectedIndex].text
    );

  }

  // --------------------------------------------------
  // CONTINUE / FINAL SUMMARY / CELEBRATION
  // --------------------------------------------------

  continueToNextPhase(): void {

    if (!this.isSummaryVisible) return;

    const current = this.journeyState.currentPhase();

    this.pulseHud('gold');

    this.clearTimers();

    if (current === 'PHASE_1') {

      this.journeyState.currentPhase.set('PHASE_2');

      this.loadScriptForPhase('PHASE_2');

      return;

    }

    if (current === 'PHASE_2') {

      this.journeyState.currentPhase.set('PHASE_3');

      this.loadScriptForPhase('PHASE_3');

      return;

    }

    if (current === 'PHASE_3') {

      // First show the combined summary.
      this.isSummaryVisible = false;

      this.isFinalSummaryVisible = true;

      this.cdr.markForCheck();

      this.scrollToLatest();

    }

  }

  goToCelebration(): void {

    if (!this.isFinalSummaryVisible) return;

    this.isCelebrationReady = true;

    this.pulseHud('gold');

    this.clearTimers();

    this.journeyState.currentPhase.set('CELEBRATION');

    this.cdr.markForCheck();

  }

  // --------------------------------------------------
  // MESSAGE INTERACTIONS
  // --------------------------------------------------

  toggleLike(message: ChatMessage): void {

    message.liked = !message.liked;

    this.saveCurrentPhaseConversation();

    if (message.liked) {
      this.playMessagePop(820);
    }

    this.cdr.markForCheck();

  }

  toggleMinimize(): void {

    this.isMinimized = !this.isMinimized;

    this.playMessagePop(
      this.isMinimized ? 460 : 680
    );

    this.cdr.markForCheck();

    if (!this.isMinimized) {
      this.scrollToLatest();
    }

  }

  isLastOutgoingSeen(index: number): boolean {

    const message = this.messages[index];

    if (!message || message.sender !== 'manju') {
      return false;
    }

    for (let i = index + 1; i < this.messages.length; i++) {

      if (this.messages[i].sender === 'manju') {
        return false;
      }

    }

    return index < this.messages.length - 1;

  }

  // --------------------------------------------------
  // AUTO SCROLL
  // --------------------------------------------------

  private scrollToLatest(): void {

    if (!this.viewReady) return;

    requestAnimationFrame(() => {

      const element = this.chatBody?.nativeElement;

      if (!element) return;

      element.scrollTop = element.scrollHeight;

    });

  }

  // --------------------------------------------------
  // AUDIO
  // --------------------------------------------------

  private playMessagePop(freq: number): void {

    try {

      if (!this.audioCtx) {

        const Ctx =
          window.AudioContext ||
          (window as any).webkitAudioContext;

        if (Ctx) {
          this.audioCtx = new Ctx();
        }

      }

      if (!this.audioCtx) return;

      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;

      const oscillator = this.audioCtx.createOscillator();

      const gain = this.audioCtx.createGain();

      oscillator.type = 'sine';

      oscillator.frequency.setValueAtTime(freq, now);

      oscillator.frequency.exponentialRampToValueAtTime(
        freq * 1.35,
        now + 0.06
      );

      gain.gain.setValueAtTime(0.035, now);

      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + 0.09
      );

      oscillator.connect(gain);

      gain.connect(this.audioCtx.destination);

      oscillator.start(now);

      oscillator.stop(now + 0.09);

    } catch {
      // Audio may be blocked until the user interacts.
    }

  }

  // --------------------------------------------------
  // HUD
  // --------------------------------------------------

  private pulseHud(color: 'blue' | 'gold' | 'red'): void {

    window.dispatchEvent(
      new CustomEvent('jarvis-pulse', {
        detail: { color }
      })
    );

  }

  private getFormattedTime(): string {

    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

  }

  // --------------------------------------------------
  // CLEANUP
  // --------------------------------------------------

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
      void this.audioCtx.close().catch(() => {});
    }

  }

}
