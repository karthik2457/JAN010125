import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JarvisHudComponent } from './jarvis-hud.component';

describe('JarvisHudComponent', () => {
  let component: JarvisHudComponent;
  let fixture: ComponentFixture<JarvisHudComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [JarvisHudComponent]
    });
    fixture = TestBed.createComponent(JarvisHudComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
