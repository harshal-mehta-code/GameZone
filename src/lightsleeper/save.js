const KEY = 'gamezone.lightsleeper.v1', base = () => ({ v: 1, best: 0, runs: 0, ever: 0, feather: 'goose', seen2: {}, big: 0, day: null, seen: {}, run: null, set: { sfx: true, music: true } });
export function load() { const b = base(); try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? { ...b, ...s, set: { ...b.set, ...s.set } } : b; } catch { return b; } }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ } }
