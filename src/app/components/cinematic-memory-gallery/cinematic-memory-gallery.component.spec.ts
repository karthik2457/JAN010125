import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CinematicMemoryGalleryComponent } from './cinematic-memory-gallery.component';

describe('CinematicMemoryGalleryComponent', () => {
  let component: CinematicMemoryGalleryComponent;
  let fixture: ComponentFixture<CinematicMemoryGalleryComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CinematicMemoryGalleryComponent]
    });
    fixture = TestBed.createComponent(CinematicMemoryGalleryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
