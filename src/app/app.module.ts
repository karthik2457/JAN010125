import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { WaveEngineComponent } from './components/wave-engine/wave-engine.component';
import { LockScreenComponent } from './components/lock-screen/lock-screen.component';
import { StoryPhasesComponent } from './components/story-phases/story-phases.component';
import { CelebrationComponent } from './components/celebration/celebration.component';
import { JarvisHudComponent } from './components/jarvis-hud/jarvis-hud.component';
import { MemoryUniverseComponent } from './components/memory-universe/memory-universe.component';
import { CinematicMemoryGalleryComponent } from './components/cinematic-memory-gallery/cinematic-memory-gallery.component';
import { MultilingualPortraitComponent } from './components/multilingual-portrait/multilingual-portrait.component';


@NgModule({
  declarations: [
    AppComponent,
    WaveEngineComponent,
    LockScreenComponent,
    StoryPhasesComponent,
    CelebrationComponent,
    JarvisHudComponent,
    MultilingualPortraitComponent
   
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    CinematicMemoryGalleryComponent,
    MemoryUniverseComponent
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
