import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemoryUniverseComponent } from './memory-universe.component';

describe('MemoryUniverseComponent', () => {
  let component: MemoryUniverseComponent;
  let fixture: ComponentFixture<MemoryUniverseComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MemoryUniverseComponent]
    });
    fixture = TestBed.createComponent(MemoryUniverseComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
