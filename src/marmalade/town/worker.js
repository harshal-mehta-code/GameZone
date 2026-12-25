import { Writer } from './mesh.js'; import { block, X0, CX, CZ } from './plan.js';
const w = new Writer(); let props = { props: {} };
onmessage = ({ data: d }) => { if (d.props) { props = d.props; return; } w.reset(X0 + (d.i + 0.5) * CX, (d.j + 0.5) * CZ); const B = block(d.i, d.j, w, d.det, props), k = w.pack(); postMessage({ i: d.i, j: d.j, det: d.det, k, B: { S: B.S, spots: B.spots, lamps: B.lamps, K: B.K } }, [k.p.buffer, k.n.buffer, k.uv.buffer, k.c.buffer, k.e.buffer, k.ix.buffer]); };
