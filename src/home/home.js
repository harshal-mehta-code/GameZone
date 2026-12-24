// Shows how far you have got, straight from what each game saved on this device.
try {
  const s = JSON.parse(localStorage.getItem('gamezone.wingbeat.v1') || 'null');
  if (s && s.best) document.getElementById('wb').textContent = `Best ${s.best.toLocaleString('en-US')} · leg ${s.bestLeg}`;
} catch { /* first visit or storage blocked */ }
