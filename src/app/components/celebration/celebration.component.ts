
import { Component, OnInit, OnDestroy, inject, } from '@angular/core';
import { JourneyStateService } from 'src/app/services/journey-state.service';
import { AudioService } from 'src/app/services/audio.service';

interface CapsuleItem {
  id: string;
  type: 'note' | 'song' | 'image';
  content: string;
  label?: string;
  createdAt: string;
}

interface EncryptedCapsule {
  format: 'kk-2457-encrypted-capsule';
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  count: number;
}

@Component({
  selector: 'app-celebration',
  templateUrl: './celebration.component.html',
  styleUrls: ['./celebration.component.scss']
})
export class CelebrationComponent implements OnInit, OnDestroy {

  private journeyState = inject(JourneyStateService);
  private audioService = inject(AudioService);
  manjuPortrait = 'assets/memories/college-roses.png';

  private startCelebrationMusic(): void {
    void this.toggleAudio();
  }

  isPlaying = false;
  isCapsuleOpen = false;
  isSealed = false;
  isLegacySealed = false;
  isProcessingKey = false;
  keyDialogMode: 'create' | 'unlock' | null = null;
  capsulePassword = '';
  confirmCapsulePassword = '';
  keyError = '';
  capsuleLoadError = '';
  capsuleItemCount = 0;

  activeTab: 'note' | 'song' | 'image' = 'note';

  noteText = '';
  songTitle = '';

  selectedImageName = '';
  selectedImageData = '';

  capsuleItems: CapsuleItem[] = [];

  private readonly STORAGE_KEY = 'kk_2457_time_capsule';
  private readonly MAX_IMAGE_SIZE = 1.5 * 1024 * 1024;
  private readonly PBKDF2_ITERATIONS = 310000;
  private encryptionKey: CryptoKey | null = null;
  private pendingSave: Promise<void> = Promise.resolve();

  ngOnInit(): void {
    this.loadCapsule();
    this.startCelebrationMusic();
  }
  ngOnDestroy(): void {
    this.audioService.pause();
    document.body.classList.remove('capsule-open');
  }

  openCapsule(): void {
    this.isCapsuleOpen = true;
    document.body.classList.add('capsule-open');
  }

  async closeCapsule(): Promise<void> {
    if (this.isProcessingKey) return;

    if (this.encryptionKey) {
      this.isProcessingKey = true;
      await this.pendingSave;
      this.encryptionKey = null;
      this.capsuleItems = [];
      this.isSealed = true;
      this.isProcessingKey = false;
    }

    this.clearKeyForm();
    this.isCapsuleOpen = false;
    document.body.classList.remove('capsule-open');
  }

  async toggleAudio(): Promise<void> {
    try {
      this.isPlaying = await this.audioService.togglePlay();
    } catch (error) {
      this.isPlaying = false;
      console.warn('Celebration music could not be played:', error);
    }
  }

  addNote(): void {
    const content = this.noteText.trim();

    if (!content) return;

    void this.addItem({
      id: this.createId(),
      type: 'note',
      content,
      createdAt: this.getDate()
    }).then(saved => {
      if (saved) {
        this.noteText = '';
        this.activeTab = 'note';
        this.pulse('gold');
      }
    });
  }

  addSong(): void {
    const content = this.songTitle.trim();

    if (!content) return;

    void this.addItem({
      id: this.createId(),
      type: 'song',
      content,
      createdAt: this.getDate()
    }).then(saved => {
      if (saved) {
        this.songTitle = '';
        this.pulse('blue');
      }
    });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.');
      input.value = '';
      return;
    }

    if (file.size > this.MAX_IMAGE_SIZE) {
      alert('Please select an image smaller than 1.5 MB.');
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      this.selectedImageData = reader.result as string;
      this.selectedImageName = file.name;
    };

    reader.onerror = () => {
      alert('Unable to read this image. Please try another one.');
    };

    reader.readAsDataURL(file);
  }

  addImage(): void {
    if (!this.selectedImageData) return;

    void this.addItem({
      id: this.createId(),
      type: 'image',
      content: this.selectedImageData,
      label: this.selectedImageName || 'Memory Snapshot',
      createdAt: this.getDate()
    }).then(saved => {
      if (saved) {
        this.selectedImageData = '';
        this.selectedImageName = '';
        this.pulse('gold');
      }
    });
  }

  async removeItem(id: string): Promise<void> {
    if (this.isProcessingKey) return;

    const previousItems = this.capsuleItems;
    this.capsuleItems = this.capsuleItems.filter(item => item.id !== id);
    this.isProcessingKey = true;
    const saved = await this.saveCapsule(this.capsuleItems);
    this.isProcessingKey = false;

    if (!saved) {
      this.capsuleItems = previousItems;
      alert('Unable to save this change. Browser storage may be full or unavailable.');
      return;
    }

    this.capsuleItemCount = this.capsuleItems.length;
  }

  beginSeal(): void {
    if (!this.capsuleItems.length || this.isProcessingKey) return;

    this.keyDialogMode = 'create';
    this.keyError = '';
  }

  beginUnlock(): void {
    if (this.isProcessingKey || this.capsuleLoadError) return;

    this.keyDialogMode = this.isLegacySealed ? 'create' : 'unlock';
    this.keyError = '';
  }

  cancelKeyEntry(): void {
    if (!this.isProcessingKey) this.clearKeyForm();
  }

  async submitCapsuleKey(): Promise<void> {
    if (!this.keyDialogMode || this.isProcessingKey) return;

    this.keyError = '';
    this.isProcessingKey = true;

    try {
      if (this.keyDialogMode === 'create') {
        if (this.capsulePassword.length < 8) {
          this.keyError = 'Use a key with at least 8 characters.';
          return;
        }

        if (this.capsulePassword !== this.confirmCapsulePassword) {
          this.keyError = 'The keys do not match.';
          return;
        }

        const { envelope, key } = await this.encryptCapsule(
          this.capsuleItems,
          this.capsulePassword
        );
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(envelope));
        this.capsuleItemCount = this.capsuleItems.length;

        if (this.isLegacySealed) {
          this.encryptionKey = key;
          this.isSealed = false;
          this.isLegacySealed = false;
        } else {
          this.encryptionKey = null;
          this.capsuleItems = [];
          this.isSealed = true;
        }

        this.clearKeyForm();
        return;
      }

      const envelope = this.readEncryptedCapsule();
      const key = await this.deriveEncryptionKey(
        this.capsulePassword,
        this.decodeBase64(envelope.salt),
        envelope.iterations
      );
      const plaintext = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: this.decodeBase64(envelope.iv).buffer as ArrayBuffer
        },
        key,
        this.decodeBase64(envelope.ciphertext).buffer as ArrayBuffer
      );
      const items = this.parseCapsuleItems(
        JSON.parse(new TextDecoder().decode(plaintext))
      );

      this.capsuleItems = items;
      this.capsuleItemCount = items.length;
      this.encryptionKey = key;
      this.isSealed = false;
      this.clearKeyForm();
    } catch {
      this.keyError = this.keyDialogMode === 'unlock'
        ? 'That key did not unlock the capsule. Check it and try again.'
        : 'Unable to encrypt and save the capsule. Please try again.';
    } finally {
      this.isProcessingKey = false;
    }
  }

  restart(): void {
    this.audioService.pause();
    this.isPlaying = false;
    this.closeCapsule();
    this.journeyState.restartJourney();
  }

  private async addItem(item: CapsuleItem): Promise<boolean> {
    if (this.isProcessingKey) return false;

    const previousItems = this.capsuleItems;
    const nextItems = [item, ...previousItems];
    this.capsuleItems = nextItems;
    this.isProcessingKey = true;
    const saved = await this.saveCapsule(nextItems);
    this.isProcessingKey = false;

    if (!saved) {
      this.capsuleItems = previousItems;
      alert(
        'Unable to save this item. Browser storage may be full. ' +
        'Try removing an older photograph.'
      );
      return false;
    }

    this.capsuleItemCount = nextItems.length;
    return true;
  }

  private saveCapsule(items: CapsuleItem[]): Promise<boolean> {
    const key = this.encryptionKey;
    const save = this.pendingSave.then(async () => {
      const value = key
        ? JSON.stringify(await this.createEncryptedEnvelope(items, key))
        : JSON.stringify(items);

      localStorage.setItem(this.STORAGE_KEY, value);
    });
    this.pendingSave = save.then(() => undefined, () => undefined);

    return save.then(() => true, () => false);
  }

  private async encryptCapsule(
    items: CapsuleItem[],
    password: string
  ): Promise<{ envelope: EncryptedCapsule; key: CryptoKey }> {
    if (!crypto.subtle) throw new Error('Web Crypto is unavailable.');

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveEncryptionKey(
      password,
      salt,
      this.PBKDF2_ITERATIONS
    );
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(items))
    );

    return {
      envelope: {
        format: 'kk-2457-encrypted-capsule',
        version: 1,
        iterations: this.PBKDF2_ITERATIONS,
        salt: this.encodeBase64(salt),
        iv: this.encodeBase64(iv),
        ciphertext: this.encodeBase64(new Uint8Array(ciphertext)),
        count: items.length
      },
      key
    };
  }

  private async createEncryptedEnvelope(
    items: CapsuleItem[],
    key: CryptoKey
  ): Promise<EncryptedCapsule> {
    if (!crypto.subtle) throw new Error('Web Crypto is unavailable.');

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const current = this.readEncryptedCapsule();
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(items))
    );

    return {
      ...current,
      iv: this.encodeBase64(iv),
      ciphertext: this.encodeBase64(new Uint8Array(ciphertext)),
      count: items.length
    };
  }

  private async deriveEncryptionKey(
    password: string,
    salt: Uint8Array,
    iterations: number
  ): Promise<CryptoKey> {
    if (!crypto.subtle) throw new Error('Web Crypto is unavailable.');

    const material = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: Uint8Array.from(salt), iterations, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  private readEncryptedCapsule(): EncryptedCapsule {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (!raw) throw new Error('No encrypted capsule was found.');

    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== 'object' ||
      !('format' in value) ||
      value.format !== 'kk-2457-encrypted-capsule' ||
      !('version' in value) ||
      value.version !== 1 ||
      !('iterations' in value) ||
      typeof value.iterations !== 'number' ||
      value.iterations < 100000 ||
      value.iterations > 1000000 ||
      !('salt' in value) ||
      typeof value.salt !== 'string' ||
      !('iv' in value) ||
      typeof value.iv !== 'string' ||
      !('ciphertext' in value) ||
      typeof value.ciphertext !== 'string' ||
      !('count' in value) ||
      typeof value.count !== 'number' ||
      !Number.isInteger(value.count) ||
      value.count < 0
    ) {
      throw new Error('The encrypted capsule data is invalid.');
    }

    return value as EncryptedCapsule;
  }

  private parseCapsuleItems(value: unknown): CapsuleItem[] {
    if (
      !Array.isArray(value) ||
      !value.every(item =>
        item &&
        typeof item.id === 'string' &&
        ['note', 'song', 'image'].includes(item.type) &&
        typeof item.content === 'string' &&
        typeof item.createdAt === 'string' &&
        (item.label === undefined || typeof item.label === 'string')
      )
    ) {
      throw new Error('The decrypted capsule data is invalid.');
    }

    return value as CapsuleItem[];
  }

  private encodeBase64(bytes: Uint8Array): string {
    let binary = '';
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary);
  }

  private decodeBase64(value: string): Uint8Array {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  }

  private clearKeyForm(): void {
    this.keyDialogMode = null;
    this.capsulePassword = '';
    this.confirmCapsulePassword = '';
    this.keyError = '';
  }

  private parseLegacyItems(value: unknown): CapsuleItem[] {
    if (!Array.isArray(value)) return [];

    return value.filter(item =>
      item &&
      typeof item.id === 'string' &&
      ['note', 'song', 'image'].includes(item.type) &&
      typeof item.content === 'string' &&
      typeof item.createdAt === 'string' &&
      (item.label === undefined || typeof item.label === 'string')
    ) as CapsuleItem[];
  }

  private loadCapsule(): void {
    let storedCapsuleExists = false;

    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      storedCapsuleExists = !!raw;
      if (!raw) return;

      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        'format' in parsed &&
        parsed.format === 'kk-2457-encrypted-capsule'
      ) {
        const envelope = this.readEncryptedCapsule();
        this.isSealed = true;
        this.capsuleItemCount = envelope.count;
        return;
      }

      this.capsuleItems = this.parseLegacyItems(parsed);
      this.capsuleItemCount = this.capsuleItems.length;
      this.isLegacySealed =
        localStorage.getItem(this.STORAGE_KEY + '_sealed') === 'true';
      this.isSealed = this.isLegacySealed;

    } catch {
      this.capsuleItems = [];
      this.isSealed = storedCapsuleExists;
      this.capsuleLoadError = 'Unable to read the saved capsule. Its data has not been changed.';
    }
  }

  private createId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  private getDate(): string {
    return new Date().toLocaleString();
  }

  private pulse(color: string): void {
    window.dispatchEvent(
      new CustomEvent('jarvis-pulse', {
        detail: { color }
      })
    );  
  }
}
