/** Arcade bird flight. Pure logic, no rendering, so it can be unit-tested. */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const BASE = { cruise: 34, max: 92, turn: 1.55, climb: 1, flap: 17, charges: 3, regen: 0.42, radius: 0.55, span: 1.15 };
export class Flight {
  constructor(stats = {}) { this.s = { ...BASE, ...stats }; this.reset(0, 200, 0, 0); }
  reset(x, y, z, yaw) { Object.assign(this, { x, y, z, yaw, pitch: 0, roll: 0, speed: this.s.cruise, vy: 0, charge: this.s.charges, lift: 0, boost: 0, stun: 0, sx: 0, sy: 0, kx: 0, kz: 0, flapT: 9, tuck: 0, inv: 0 }); }
  /** Wingspan in metres. */
  get size() { return this.s.span; }
  get dir() { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  flap() {
    if (this.charge < 1 || this.stun > 0.25) return false;
    this.charge -= 1; this.boost = Math.min(1.6, this.boost + 1); this.speed = Math.min(this.s.max, this.speed + this.s.flap); this.flapT = 0; return true;
  }
  /** ix,iy in [-1,1]: right, up. dive in [0,1]. */
  step(dt, ix, iy, dive, assist = 0) {
    const s = this.s, k = 1 - Math.exp(-dt * 9);
    this.stun = Math.max(0, this.stun - dt); this.inv = Math.max(0, this.inv - dt); this.boost = Math.max(0, this.boost - dt * 0.9); this.flapT += dt;
    const ctl = this.stun > 0 ? 0.25 : 1;
    this.sx += (clamp(ix, -1, 1) * ctl - this.sx) * k; this.sy += (clamp(iy, -1, 1) * ctl - this.sy) * k; this.tuck += (dive - this.tuck) * k;
    const agility = s.turn * (1 - 0.32 * clamp((this.speed - s.cruise) / (s.max - s.cruise), 0, 1)) * (1 - this.tuck * 0.25);
    this.yaw += (this.sx * agility + assist) * dt;
    const want = clamp(this.sy * (this.sy > 0 ? 0.82 * s.climb : 0.98) - this.tuck * 0.62, -1.25, 1.0);
    this.pitch += (want - this.pitch) * (1 - Math.exp(-dt * 4.2));
    this.roll += (this.sx * 0.95 + assist * 0.3 - this.roll) * (1 - Math.exp(-dt * 6));
    // trade height for speed and back
    const g = Math.sin(this.pitch); this.speed -= g * (g < 0 ? 26 + this.tuck * 14 : 15) * dt;
    const target = s.cruise * (1 + this.boost * 0.35); const over = this.speed - target;
    this.speed -= over * (over > 0 ? 0.2 + (g > -0.12 ? 0.12 : 0) - this.tuck * 0.1 : 1.35) * dt;
    this.speed = clamp(this.speed, s.cruise * 0.5, s.max * (1 + this.tuck * 0.12));
    this.charge = Math.min(s.charges, this.charge + s.regen * dt);
    this.lift += (0 - this.lift) * (1 - Math.exp(-dt * 1.6));
    this.kx *= Math.exp(-dt * 3); this.kz *= Math.exp(-dt * 3);
    const d = this.dir; this.x += (d[0] * this.speed + this.kx) * dt; this.y += (d[1] * this.speed + this.lift) * dt; this.z += (d[2] * this.speed + this.kz) * dt;
  }
  /** Resolves contact with buildings and ground. Returns null | {type:'scrape'|'crash'|'land', nx, nz, force}. */
  collide(world, p, water = false) {
    let ev = null; const r = this.s.radius, sub = world.probe(this.x, this.y, this.z, 14, p);
    if (sub.inside || sub.wall < r) {
      const ins = sub.inside, nx = ins ? ins.nx : sub.nx, nz = ins ? ins.nz : sub.nz, d = this.dir, into = -(d[0] * nx + d[2] * nz);
      if (ins && ins.top - this.y < 7 && ins.top - this.y < ins.depth + 4) { this.y = ins.top + r; this.pitch = Math.max(this.pitch, 0.18); ev = { type: 'scrape', nx: 0, nz: 0, force: 0.3 }; }
      else {
        const push = ins ? ins.depth + r + 0.05 : r - sub.wall + 0.02; this.x += nx * push; this.z += nz * push;
        if (into > 0.62 && this.inv <= 0) { ev = { type: 'crash', nx, nz, force: into }; this.speed = this.s.cruise * 0.55; this.kx = nx * 26; this.kz = nz * 26; this.stun = 0.55; this.inv = 1.6; this.boost = 0; const tx = d[0] + 2 * into * nx, tz = d[2] + 2 * into * nz; this.yaw = Math.atan2(tx, -tz); this.pitch = 0.25; }
        else if (into > 0) { // glance: slide along the wall
          const tx = d[0] + into * nx * 1.12, tz = d[2] + into * nz * 1.12; this.yaw = Math.atan2(tx, -tz); if (into > 0.12) this.speed *= 1 - into * 0.12; ev = { type: 'scrape', nx, nz, force: into };
        }
      }
    }
    const floor = world.ground(this.x, this.z) + (water ? 0.45 : 0.7);
    if (this.y < floor) { const hard = this.pitch < -0.75 && this.inv <= 0; this.y = floor; this.pitch = Math.max(this.pitch, 0.06); if (hard) { this.speed *= 0.7; this.inv = 1.2; this.lift = 9; ev = { type: 'crash', nx: 0, nz: 0, force: 0.6 }; } else if (!ev) ev = { type: 'land', nx: 0, nz: 0, force: 0.1 }; }
    if (this.y > 1150) { this.y = 1150; this.pitch = Math.min(this.pitch, 0); }
    return ev;
  }
}
/** Gentle auto-steer away from walls straight ahead. Returns a yaw rate. */
export function windCushion(world, f, strength = 1) {
  if (strength <= 0) return 0; const look = Math.max(26, f.speed * 0.95), cy = Math.cos(f.pitch), y = f.y + Math.sin(f.pitch) * look * 0.6; let c = [0, 0, 0];
  [0, -0.42, 0.42].forEach((a, i) => { const dx = Math.sin(f.yaw + a) * cy, dz = -Math.cos(f.yaw + a) * cy; for (let s = 1; s <= 4; s++) { const t = (look * s) / 4; if (world.top(f.x + dx * t, f.z + dz * t) > y + 1) { c[i] = 1 - (s - 1) / 4; break; } } });
  if (!c[0]) return 0; const side = c[1] === c[2] ? (f.sx >= 0 ? 1 : -1) : c[1] > c[2] ? 1 : -1;
  return side * c[0] * 0.75 * strength * (1 - Math.min(1, Math.abs(f.sx)) * 0.6);
}
