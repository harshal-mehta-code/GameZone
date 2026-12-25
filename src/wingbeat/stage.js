import * as THREE from 'three';
import { U } from './world/shaders.js';
import { Skies, Shadows, Post, loadMaterials, placeholders } from './world/gfx.js';

/** Owns the picture: renderer settings, photo skies and materials, shadow maps and the camera-style finish. */
export class Stage {
  constructor(canvas, tier = 'auto') {
    placeholders(); this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, alpha: false }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.info.autoReset = false;
    this.skies = new Skies(this.r); this.post = new Post(this.r); this.setTier(tier); this.speed = 0;
  }
  world(w) { w.q = this.far ?? 1; const x = this.shadows?.extra || []; this.shadows?.dispose(); this.w = w; this.shadows = new Shadows(this.r, w, this.low ? 1024 : 2048); this.shadows.extra = x; }
  /** low drops room interiors, mirrored skylines, light shafts and half the shadow detail. */
  setTier(t, far = 1, samples = 4) {
    const was = this.low; this.low = t === 'low'; this.far = far; U.uQ.value = this.low ? 0 : 1; this.post.quality = this.low ? 0 : 1; if (this.post.samples !== samples) { this.post.samples = samples; this.post.w = 0; }
    if (this.w) { this.w.q = far; if (was !== this.low) this.world(this.w); }
  }
  restore() { placeholders(); this.load(); this.skies.restore(); this.shadows.reset(); }
  load() { return loadMaterials(this.r).catch(() => {}); }
  size(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.post.size(w * dpr, h * dpr); U.uPx.value = h * dpr * 0.9; }
  update(x, z, yaw, all) { this.shadows.update(x, z, Math.sin(yaw), -Math.cos(yaw), all); }
  draw(scene, cam) { this.r.info.reset(); this.post.render(scene, cam, this.speed, 1 + U.uNight.value * 0.35); }
}
