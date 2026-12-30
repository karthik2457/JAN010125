import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MultilingualPortraitComponent } from './multilingual-portrait.component';

describe('MultilingualPortraitComponent', () => {
  let component: MultilingualPortraitComponent;
  let fixture: ComponentFixture<MultilingualPortraitComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MultilingualPortraitComponent]
    });
    fixture = TestBed.createComponent(MultilingualPortraitComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
