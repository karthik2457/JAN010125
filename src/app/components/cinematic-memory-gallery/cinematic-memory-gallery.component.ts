import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';



export interface MemoryGalleryItem {
  id: number;
  title: string;
  subtitle: string;
  image: string;
  phase: 'PHASE_1' | 'PHASE_2' | 'PHASE_3';
}

@Component({
  selector: 'app-cinematic-memory-gallery',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cinematic-memory-gallery.component.html',
  styleUrls: ['./cinematic-memory-gallery.component.scss']
})
export class CinematicMemoryGalleryComponent {

  @Input() memories: MemoryGalleryItem[] = [];

  @Input() activeMemoryId: number | null = null;

  @Output() memorySelected =
    new EventEmitter<MemoryGalleryItem>();

  @ViewChild('galleryTrack')
  galleryTrack!: ElementRef<HTMLDivElement>;

  selectMemory(memory: MemoryGalleryItem): void {

    this.memorySelected.emit(memory);
  }

  scrollGallery(direction: 'left' | 'right'): void {

    if (!this.galleryTrack) return;

    const distance = direction === 'left' ? -250 : 250;

    this.galleryTrack.nativeElement.scrollBy({
      left: distance,
      behavior: 'smooth'
    });
  }

  trackByMemory(
    index: number,
    memory: MemoryGalleryItem
  ): number {

    return memory.id;
  }

}