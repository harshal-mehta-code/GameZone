// Shows how far you have got, straight from what each game saved on this device.
try {
  const s = JSON.parse(localStorage.getItem('gamezone.wingbeat.v1') || 'null');
  if (s && s.best) document.getElementById('wb').textContent = `Best ${s.best.toLocaleString('en-US')} · leg ${s.bestLeg}`;
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.shadowcraft.v1') || 'null'), n = Object.keys(s?.found || {}).length;
  if (n) document.getElementById('sc').textContent = `${n} of 128 found${s.best ? ` · best run ${s.best.toLocaleString('en-US')}` : ''}`;
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.marmalade.v1') || 'null'), n = Object.keys(s?.diary || {}).length;
  if (s && (s.best || n)) document.getElementById('mm').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 32 memories`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.wallflower.v1') || 'null'), n = Object.keys(s?.papers || {}).length;
  if (s && (s.best || n)) document.getElementById('wf').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 16 papers`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.ravel.v1') || 'null'), n = Object.keys(s?.found || {}).length;
  if (s && (s.best || s.solved || n)) document.getElementById('rv').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.solved && `${s.solved} patterns`, n && `${n} pictures`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
