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
  const s = JSON.parse(localStorage.getItem('gamezone.foldaway.v1') || 'null'), n = Object.values(s?.stars || {}).reduce((a, b) => a + b, 0);
  if (s && (n || s.best)) document.getElementById('fa').textContent = [n && `${n} of 180 stars`, s.best && `best book ${s.best.toLocaleString('en-US')}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.moonpull.v1') || 'null'), n = Object.values(s?.stars || {}).reduce((a, b) => a + b, 0);
  if (s && (s.best || n)) document.getElementById('mp').textContent = [n && `${n} of 72 moons`, s.best && `Best ${s.best.toLocaleString('en-US')}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.sunchaser.v1') || 'null');
  if (s && s.best) document.getElementById('sr').textContent = `Best ${s.best.toLocaleString('en-US')} · ${((s.far || 0) / 1000).toFixed(1)} km`;
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.wallflower.v1') || 'null'), n = Object.keys(s?.papers || {}).length;
  if (s && (s.best || n)) document.getElementById('wf').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 16 papers`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.redqueen.v1') || 'null'), n = Object.keys(s?.tricks || {}).length;
  if (s && (s.best || n)) document.getElementById('rq').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 40 trick shots`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.downstroke.v1') || 'null'), n = s?.words?.length;
  if (s && (s.best || n)) document.getElementById('ds').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n.toLocaleString('en-US')} words printed`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.isobar.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('ib').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} landed`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.standstill.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('ss').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} rides stopped`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.bokeh.v1') || 'null');
  if (s && (s.best || s.lights)) document.getElementById('bk').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.lights && `${s.lights.toLocaleString('en-US')} lights`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.whiff.v1') || 'null');
  if (s && (s.best || s.finds)) document.getElementById('wh').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.finds && `${s.finds} found`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.bulb.v1') || 'null'), n = Object.keys(s?.album || {}).length;
  if (s && (s.best || n)) document.getElementById('bb').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 45 pictures`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.ruckus.v1') || 'null');
  if (s && (s.best || s.tidy)) document.getElementById('rk').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.tidy && `Toys tidied: ${s.tidy}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.pocketful.v1') || 'null'), n = Object.keys(s?.found || {}).length;
  if (s && (s.best || n)) document.getElementById('pf').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, n && `${n} of 18 animals`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.ravel.v1') || 'null'), n = Object.keys(s?.found || {}).length;
  if (s && (s.best || s.solved || n)) document.getElementById('rv').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.solved && `${s.solved} patterns`, n && `${n} pictures`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.sandsong.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('sg').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} beads home`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.lacewing.v1') || 'null');
  if (s && (s.best || s.made)) document.getElementById('lw').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.made && `${s.made.toLocaleString('en-US')} ${s.made === 1 ? 'doily' : 'doilies'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.gurgle.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('gg').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} swallowed`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.fittoburst.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('fb').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} ${s.ever === 1 ? 'dish' : 'dishes'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.shakedown.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('sd').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} soaked`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.solemate.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('sm').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} m`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.sideeye.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('se').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} ${s.ever === 1 ? 'fright' : 'frights'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.scritch.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('sc').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} ${s.ever === 1 ? 'bug' : 'bugs'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.copythat.v1') || 'null'), odd = Object.keys(s?.wall || {}).length;
  if (s && (s.best || odd)) document.getElementById('ct').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, odd && `${odd} odd ${odd === 1 ? 'copy' : 'copies'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.lightsleeper.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('ls').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} ${s.ever === 1 ? 'dream' : 'dreams'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.waxon.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('wx').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.ever && `${s.ever.toLocaleString('en-US')} joined`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.pinfold.v1') || 'null');
  if (s && (s.best || s.ever)) document.getElementById('pn').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.pics?.length && `${s.pics.length} of 16 pictures`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
try {
  const s = JSON.parse(localStorage.getItem('gamezone.curlicue.v1') || 'null');
  if (s && (s.best || s.made)) document.getElementById('cq').textContent = [s.best && `Best ${s.best.toLocaleString('en-US')}`, s.made && `${s.made.toLocaleString('en-US')} ${s.made === 1 ? 'drawing' : 'drawings'}`].filter(Boolean).join(' · ');
} catch { /* first visit or storage blocked */ }
