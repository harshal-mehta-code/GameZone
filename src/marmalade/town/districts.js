const h = (s) => s.split(' ').map((c) => parseInt(c, 16));
/** Each stretch of coast has its own look. wm: wall materials, flat: share of roof terraces, green: gardens, lit: string lights. */
export const DISTRICTS = [
  { id: 'row', name: "Fishermen's Row", wall: h('e8b9a0 f0d9a8 b9d3d6 e7c9c0 d9e0c4 e9a78f f2e3c6'), sh: h('2f6f7a 3d7a5a 8a3f32 27506e 4c6b8a'), roof: h('b0684a a35a40 b87856'), wm: [0, 1, 1], flat: 0.12, green: 0.18, lit: 0.35, leaf: h('5f7f35 6d8a3a'), bloom: h('d8486a e8894a') },
  { id: 'old', name: 'Old Town', wall: h('dba568 e3bd84 c98d5e d9b58c cf9f79 e6cfa6'), sh: h('4d6b46 6b4a30 7a3b2a 45604f'), roof: h('9f5a40 94523c aa6a4c'), wm: [0, 2, 3, 0], flat: 0.08, green: 0.2, lit: 0.45, leaf: h('56743a 4c6b34'), bloom: h('c93f5a d96a3a') },
  { id: 'white', name: 'White Steps', wall: h('f4f1ea f6f3ee efeae0 f3eee6'), sh: h('2c62a8 3a78bd 2a5590 4a8ac4'), roof: h('b57a5c bd8468'), wm: [1, 1, 0], flat: 0.68, green: 0.2, lit: 0.3, leaf: h('6a8b46 5d8040'), bloom: h('d63a8a c92f9c e0559a') },
  { id: 'lemon', name: 'Lemon Gardens', wall: h('f3e2ae f0d48c e9dcc0 f5e9cf e6c98f'), sh: h('4f7f4c 6a8f55 39684f 8a7a3a'), roof: h('aa674a b27252'), wm: [0, 1, 2], flat: 0.2, green: 0.46, lit: 0.3, leaf: h('5c8a34 6f9a3e'), bloom: h('f2cf3a f5d94e') },
  { id: 'lantern', name: 'Lantern Quarter', wall: h('b98f72 a8877a c7a78a 9c7f70 c49a80'), sh: h('5a2f2a 2f4a4a 6a4a2a 3a3a55'), roof: h('8f4a35 9c5540 7e4434'), wm: [3, 2, 0], flat: 0.15, green: 0.16, lit: 0.9, leaf: h('b0702a c2562a 8a7a34'), bloom: h('d8482f e0703a') },
];
