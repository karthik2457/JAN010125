import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  NgZone
} from '@angular/core';

import * as THREE from 'three';

@Component({
  selector: 'app-memory-universe',
  standalone: true,
  templateUrl: './memory-universe.component.html',
  styleUrls: ['./memory-universe.component.scss']
})
export class MemoryUniverseComponent implements AfterViewInit, OnDestroy {

  @ViewChild('rendererContainer', { static: true })
  rendererContainer!: ElementRef<HTMLDivElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;

  private animationId = 0;

  private core!: THREE.Mesh;
  private innerCore!: THREE.Mesh;

  private outerRing!: THREE.Mesh;
  private middleRing!: THREE.Mesh;
  private innerRing!: THREE.Mesh;

  private particleSystem!: THREE.Points;

  private resizeObserver?: ResizeObserver;

  private clock = new THREE.Clock();

  private reducedMotion = false;

  constructor(private ngZone: NgZone) {}

  ngAfterViewInit(): void {
    this.reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    this.initializeUniverse();

    this.resizeObserver = new ResizeObserver(() => {
      this.onResize();
    });

    this.resizeObserver.observe(
      this.rendererContainer.nativeElement
    );

    this.ngZone.runOutsideAngular(() => {
      this.animate();
    });
  }

  private initializeUniverse(): void {

    const container = this.rendererContainer.nativeElement;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // SCENE
    this.scene = new THREE.Scene();

    // CAMERA
    this.camera = new THREE.PerspectiveCamera(
      55,
      width / height,
      0.1,
      100
    );

    this.camera.position.set(0, 0, 8);

    // RENDERER
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.75)
    );

    this.renderer.setSize(width, height);

    this.renderer.setClearColor(0x000000, 0);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.appendChild(this.renderer.domElement);

    // CORE
    this.createCore();

    // ORBIT RINGS
    this.createOrbitRings();

    // PARTICLES
    this.createParticles();

    // STAR FIELD
    this.createStars();
  }

  private createCore(): void {

    const geometry = new THREE.IcosahedronGeometry(1.25, 3);

    const material = new THREE.MeshBasicMaterial({
      color: 0x08bce9,
      wireframe: true,
      transparent: true,
      opacity: 0.30
    });

    this.core = new THREE.Mesh(geometry, material);

    this.scene.add(this.core);

    // INNER CORE
    const innerGeometry = new THREE.IcosahedronGeometry(0.76, 2);

    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0x168fdb,
      wireframe: true,
      transparent: true,
      opacity: 0.65
    });

    this.innerCore = new THREE.Mesh(
      innerGeometry,
      innerMaterial
    );

    this.scene.add(this.innerCore);

    // CENTRAL GLOW
    const glowGeometry = new THREE.SphereGeometry(0.48, 32, 32);

    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x087eaf,
      transparent: true,
      opacity: 0.20
    });

    const glow = new THREE.Mesh(glowGeometry, glowMaterial);

    this.scene.add(glow);
  }

  private createOrbitRings(): void {

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x10c9ff,
      transparent: true,
      opacity: 0.55,
      wireframe: true
    });

    // OUTER RING
    const outerGeometry = new THREE.TorusGeometry(
      2.15,
      0.012,
      8,
      180
    );

    this.outerRing = new THREE.Mesh(
      outerGeometry,
      ringMaterial.clone()
    );

    this.outerRing.rotation.x = Math.PI / 2.4;

    this.scene.add(this.outerRing);

    // MIDDLE RING
    const middleGeometry = new THREE.TorusGeometry(
      1.75,
      0.008,
      8,
      140
    );

    this.middleRing = new THREE.Mesh(
      middleGeometry,
      ringMaterial.clone()
    );

    this.middleRing.rotation.x = Math.PI / 3;
    this.middleRing.rotation.y = Math.PI / 5;

    this.scene.add(this.middleRing);

    // INNER RING
    const innerGeometry = new THREE.TorusGeometry(
      1.35,
      0.008,
      8,
      120
    );

    this.innerRing = new THREE.Mesh(
      innerGeometry,
      ringMaterial.clone()
    );

    this.innerRing.rotation.y = Math.PI / 2;

    this.scene.add(this.innerRing);
  }

  private createParticles(): void {

    const count = 650;

    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {

      const radius = 2.1 + Math.random() * 3.5;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] =
        radius * Math.sin(phi) * Math.cos(theta);

      positions[i * 3 + 1] =
        radius * Math.sin(phi) * Math.sin(theta);

      positions[i * 3 + 2] =
        radius * Math.cos(phi);
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x45dfff,
      size: 0.025,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true
    });

    this.particleSystem = new THREE.Points(
      geometry,
      material
    );

    this.scene.add(this.particleSystem);
  }

  private createStars(): void {

    const count = 350;

    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {

      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x8ddfff,
      size: 0.012,
      transparent: true,
      opacity: 0.55
    });

    const stars = new THREE.Points(geometry, material);

    this.scene.add(stars);
  }

  private animate = (): void => {

    if (!this.renderer) return;

    this.animationId = requestAnimationFrame(this.animate);

    if (!this.reducedMotion) {

      const elapsed = this.clock.getElapsedTime();

      this.core.rotation.y = elapsed * 0.12;
      this.core.rotation.x = elapsed * 0.08;

      this.innerCore.rotation.y = -elapsed * 0.18;
      this.innerCore.rotation.z = elapsed * 0.10;

      this.outerRing.rotation.z = elapsed * 0.07;

      this.middleRing.rotation.x =
        Math.PI / 3 + Math.sin(elapsed * 0.25) * 0.12;

      this.middleRing.rotation.z = -elapsed * 0.10;

      this.innerRing.rotation.y = elapsed * 0.16;

      this.particleSystem.rotation.y = elapsed * 0.025;

      const pulse = 1 + Math.sin(elapsed * 1.5) * 0.025;

      this.core.scale.setScalar(pulse);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private onResize(): void {

    if (!this.renderer || !this.camera) return;

    const container = this.rendererContainer.nativeElement;

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    this.camera.aspect = width / height;

    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  ngOnDestroy(): void {

    cancelAnimationFrame(this.animationId);

    this.resizeObserver?.disconnect();

    if (this.scene) {

      this.scene.traverse((object) => {

        const mesh = object as THREE.Mesh;

        if (mesh.geometry) {
          mesh.geometry.dispose();
        }

        if (mesh.material) {

          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];

          materials.forEach(material => material.dispose());
        }
      });
    }

    if (this.renderer) {

      this.renderer.dispose();

      this.renderer.domElement.remove();
    }
  }
}