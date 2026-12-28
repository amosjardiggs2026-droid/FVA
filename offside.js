(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const box = document.createElement('div');
  box.innerHTML = '<h2>Automatic offside line</h2>' +
    '<p>Defending shirt colour: <input id="def" value="light blue" size="10"> ' +
    'Attacking shirt colour: <input id="att" value="dark blue" size="10"></p>' +
    '<label>Photo: <input type="file" accept="image/*"></label> <button>Use paused video picture</button>' +
    '<p></p><canvas width="0" height="0" style="width:100%;touch-action:none"></canvas>';
  document.getElementById('stop').parentElement.append(box);

  const [def, att, file] = box.querySelectorAll('input');
  const use = box.querySelector('button'), canvas = box.querySelector('canvas');
  const info = box.querySelectorAll('p')[1];
  const g = canvas.getContext('2d'), base = document.createElement('canvas');
  const colours = ['orange', 'orange', 'magenta', 'magenta', 'yellow', 'red'];
  const help = 'Drag the two ORANGE dots onto one white line that runs like the goal line, and the two ' +
    'PINK dots onto another such line. Put YELLOW on the defender’s feet and RED on the attacker’s feet.';
  let points = [], held = -1, job = 0;

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function line([a, b, c], colour) {
    const W = canvas.width, H = canvas.height;
    if (!a && !b) return;
    g.strokeStyle = colour;
    g.lineWidth = Math.max(2, W / 400);
    g.beginPath();
    if (Math.abs(b) > Math.abs(a)) { g.moveTo(0, -c / b); g.lineTo(W, -(a * W + c) / b); }
    else { g.moveTo(-c / a, 0); g.lineTo(-(b * H + c) / a, H); }
    g.stroke();
  }
  function draw() {
    g.drawImage(base, 0, 0);
    if (points.length < 6) return;
    const first = cross(points[0], points[1]), second = cross(points[2], points[3]);
    const meet = cross(first, second);
    line(first, 'orange');
    line(second, 'magenta');
    line(cross(points[4], meet), 'yellow');
    line(cross(points[5], meet), 'red');
    points.forEach((q, i) => {
      g.fillStyle = colours[i];
      g.strokeStyle = 'black';
      g.beginPath();
      g.arc(q[0], q[1], canvas.width / 90, 0, 7);
      g.fill();
      g.stroke();
    });
  }

  async function analyze(source, width, height) {
    const mine = ++job, scale = Math.min(1, 1280 / width);
    const W = base.width = canvas.width = Math.round(width * scale);
    const H = base.height = canvas.height = Math.round(height * scale);
    base.getContext('2d').drawImage(source, 0, 0, W, H);
    points = [];
    draw();
    info.textContent = 'Scanning the field…';
    const question = 'Reply ONLY JSON. Points are [x,y] from 0 to 1000 across width and height: ' +
      '{"line1":[[x,y],[x,y]],"line2":[[x,y],[x,y]],"defender":[x,y],"attacker":[x,y]}. ' +
      'line1 and line2 are two different WHITE painted lines parallel to the goal line (goal line, goal area ' +
      'front line or penalty area front line). Both points of a line must lie on the paint, far apart. ' +
      'defender: feet of the ' + def.value + ' shirt outfield player nearest the goal line. ' +
      'attacker: feet of the ' + att.value + ' shirt player nearest the goal line.';
    let found = null, problem = '';
    try {
      const response = await fetch(API, { method: 'POST', body: JSON.stringify({
        code: document.querySelector('#report input[type=password]').value,
        question: question, image: base.toDataURL('image/jpeg', .85).split(',')[1] }) });
      const result = await response.json();
      if (result.error) throw new Error(result.error);
      const data = JSON.parse(result.answer.match(/\{[\s\S]*\}/)[0]);
      const list = [...data.line1, ...data.line2, data.defender, data.attacker];
      if (list.length !== 6 || list.some(q => !Array.isArray(q) || !q.every(Number.isFinite))) throw new Error('unclear answer');
      found = list.map(q => [q[0] * W / 1000, q[1] * H / 1000, 1]);
    } catch (e) { problem = e.message; }
    if (mine !== job) return;
    points = found || [[.3, .3], [.3, .7], [.7, .3], [.7, .7], [.4, .5], [.6, .5]].map(q => [q[0] * W, q[1] * H, 1]);
    info.textContent = (found ? 'AI estimate. ' : 'AI could not scan (' + problem + '). ') + help;
    draw();
  }

  const at = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height, 1];
  };
  canvas.onpointerdown = e => {
    const q = at(e), far = points.map(d => Math.hypot(d[0] - q[0], d[1] - q[1]));
    held = far.indexOf(Math.min(...far));
    if (far[held] > canvas.width / 12) held = -1;
    else canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => { if (held >= 0) { points[held] = at(e); draw(); } };
  canvas.onpointerup = canvas.onpointercancel = () => { held = -1; };

  file.onchange = () => {
    if (!file.files[0]) return;
    const image = new Image();
    image.onload = () => analyze(image, image.width, image.height);
    image.onerror = () => { info.textContent = 'This photo cannot be opened.'; };
    image.src = URL.createObjectURL(file.files[0]);
  };
  use.onclick = () => {
    if (p.videoWidth) { halt(); analyze(p, p.videoWidth, p.videoHeight); }
    else info.textContent = 'Load a video first.';
  };
})();
