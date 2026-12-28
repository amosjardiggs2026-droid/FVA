(function () {
  const player = document.getElementById('player');
  const make = text => Object.assign(document.createElement('button'), { textContent: text });
  const open = make('🥅 Goal line'), keep = make('📷 Save line'), close = make('✖ Close');
  const help = document.createElement('p');
  help.textContent = 'Drag the two ORANGE dots onto the back edge of the goal line. A goal needs the WHOLE ball ' +
    'past the line. Only reliable from a camera level with the goal line.';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;touch-action:none';
  const tools = document.createElement('div');
  tools.append(help, canvas, keep, close);
  tools.hidden = true;
  player.append(open, tools);

  const g = canvas.getContext('2d'), frame = document.createElement('canvas');
  let dots = [], held = -1;

  function draw() {
    const W = canvas.width, H = canvas.height;
    g.drawImage(frame, 0, 0);
    const [a, b] = dots, dx = b[0] - a[0], dy = b[1] - a[1];
    const far = 4 * (W + H) / (Math.hypot(dx, dy) || 1);
    g.strokeStyle = 'yellow';
    g.lineWidth = Math.max(2, W / 500);
    g.beginPath();
    g.moveTo(a[0] - dx * far, a[1] - dy * far);
    g.lineTo(a[0] + dx * far, a[1] + dy * far);
    g.stroke();
    // Small rings, so the paint under each dot stays visible.
    g.strokeStyle = 'orange';
    dots.forEach(d => { g.beginPath(); g.arc(d[0], d[1], W / 60, 0, 7); g.stroke(); });
    if (held < 0) return;
    // Magnifier in the corner away from your finger.
    const d = dots[held], size = W / 4, x = d[0] < W / 2 ? W - size : 0;
    g.drawImage(frame, d[0] - size / 8, d[1] - size / 8, size / 4, size / 4, x, 0, size, size);
    g.strokeRect(x, 0, size, size);
    g.beginPath();
    g.moveTo(x + size / 2 - 12, size / 2);
    g.lineTo(x + size / 2 + 12, size / 2);
    g.moveTo(x + size / 2, size / 2 - 12);
    g.lineTo(x + size / 2, size / 2 + 12);
    g.stroke();
  }

  const at = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
  };
  canvas.onpointerdown = e => {
    const q = at(e), far = dots.map(d => Math.hypot(d[0] - q[0], d[1] - q[1]));
    held = far.indexOf(Math.min(...far));
    if (far[held] > canvas.width / 10) { held = -1; return; }
    canvas.setPointerCapture(e.pointerId);
    draw();
  };
  canvas.onpointermove = e => { if (held >= 0) { dots[held] = at(e); draw(); } };
  canvas.onpointerup = canvas.onpointercancel = () => { if (held >= 0) { held = -1; draw(); } };

  open.onclick = () => {
    if (!p.videoWidth) return;
    halt();
    const w = p.videoWidth / z, h = p.videoHeight / z;
    frame.width = canvas.width = w;
    frame.height = canvas.height = h;
    frame.getContext('2d').drawImage(p, ox * (p.videoWidth - w), oy * (p.videoHeight - h), w, h, 0, 0, w, h);
    dots = [[w * .7, h * .3], [w * .85, h * .7]];
    tools.hidden = false;
    draw();
    tools.scrollIntoView({ behavior: 'smooth' });
  };
  close.onclick = () => { tools.hidden = true; };
  keep.onclick = () => {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/jpeg', .9);
    a.download = 'fva-goal-line.jpg';
    a.click();
  };
})();
