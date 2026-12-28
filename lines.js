(function () {
  const player = document.getElementById('player');
  const make = text => Object.assign(document.createElement('button'), { textContent: text });
  const off = make('📏 Offside line'), goal = make('🥅 Goal line');
  const undo = make('↩ Undo'), keep = make('📷 Save lines'), close = make('✖ Close');
  const help = document.createElement('p');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;touch-action:manipulation;cursor:crosshair';
  const tools = document.createElement('div');
  tools.append(help, canvas, undo, keep, close);
  tools.hidden = true;
  player.append(off, goal, tools);

  const g = canvas.getContext('2d');
  const frame = document.createElement('canvas');
  let mode = '', taps = [];

  const steps = {
    offside: [
      'Tap a point on a pitch line that runs ACROSS the field like the goal line (for example the penalty area front line).',
      'Tap a second point, far along the SAME line.',
      'Tap a point on ANOTHER line that runs the same way (goal line or goal area line).',
      'Tap a second point on that other line.',
      'Tap the part of the second-last defender nearest the goal line, at ground level.',
      'Tap the same for the attacker.',
      'Yellow = defender, red = attacker. Judge at the moment the ball is played. This is an aid, not an official decision.'
    ],
    goal: [
      'Tap the back edge of the goal line, at one goalpost.',
      'Tap the back edge of the goal line, at the other goalpost.',
      'It is a goal only if the WHOLE ball is past the line. Reliable only from a camera level with the goal line.'
    ]
  };

  // A point is [x, y, 1]. The cross product gives lines and where they meet.
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  function line(l, colour) {
    const a = l[0], b = l[1], c = l[2], W = canvas.width, H = canvas.height;
    if (!a && !b) return;
    g.strokeStyle = colour;
    g.lineWidth = Math.max(2, W / 400);
    g.beginPath();
    if (Math.abs(b) > Math.abs(a)) { g.moveTo(0, -c / b); g.lineTo(W, -(a * W + c) / b); }
    else { g.moveTo(-c / a, 0); g.lineTo(-(b * H + c) / a, H); }
    g.stroke();
  }

  function draw() {
    g.drawImage(frame, 0, 0);
    const size = Math.max(4, canvas.width / 200);
    if (mode === 'offside') {
      if (taps.length >= 2) line(cross(taps[0], taps[1]), 'white');
      if (taps.length >= 4) {
        line(cross(taps[2], taps[3]), 'white');
        const meet = cross(cross(taps[0], taps[1]), cross(taps[2], taps[3]));
        if (taps[4]) line(cross(taps[4], meet), 'yellow');
        if (taps[5]) line(cross(taps[5], meet), 'red');
      }
    } else if (taps.length >= 2) line(cross(taps[0], taps[1]), 'yellow');
    g.fillStyle = 'cyan';
    taps.forEach(t => { g.beginPath(); g.arc(t[0], t[1], size, 0, 7); g.fill(); });
    help.textContent = steps[mode][taps.length];
  }

  function open(kind) {
    if (!p.videoWidth) return;
    halt();
    const w = p.videoWidth / z, h = p.videoHeight / z;
    frame.width = canvas.width = w;
    frame.height = canvas.height = h;
    frame.getContext('2d').drawImage(p, ox * (p.videoWidth - w), oy * (p.videoHeight - h), w, h, 0, 0, w, h);
    mode = kind;
    taps = [];
    tools.hidden = false;
    draw();
    tools.scrollIntoView({ behavior: 'smooth' });
  }

  canvas.onclick = e => {
    if (taps.length >= steps[mode].length - 1) return;
    const r = canvas.getBoundingClientRect();
    taps.push([(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height, 1]);
    draw();
  };
  off.onclick = () => open('offside');
  goal.onclick = () => open('goal');
  undo.onclick = () => { taps.pop(); draw(); };
  close.onclick = () => { tools.hidden = true; };
  keep.onclick = () => {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/jpeg', .9);
    a.download = 'fva-' + mode + '-line.jpg';
    a.click();
  };
})();
