(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const box = document.createElement('div');
  box.innerHTML = '<h2>Automatic offside line</h2><label>Photo: <input type="file" accept="image/*"></label> ' +
    '<button>Use paused video picture</button><p></p><canvas style="width:100%" width="0" height="0"></canvas>' +
    '<label>Move a point, then tap the picture: <select><option value="">none</option>' +
    '<option value="0">Line A, point 1</option><option value="1">Line A, point 2</option>' +
    '<option value="2">Line B, point 1</option><option value="3">Line B, point 2</option>' +
    '<option value="4">Defender (yellow)</option><option value="5">Attacker (red)</option></select></label>';
  document.getElementById('stop').parentElement.append(box);

  const file = box.querySelector('input'), use = box.querySelector('button');
  const info = box.querySelector('p'), canvas = box.querySelector('canvas'), pick = box.querySelector('select');
  const g = canvas.getContext('2d'), base = document.createElement('canvas');
  let points = [], job = 0;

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
    line(first, 'white');
    line(second, 'white');
    line(cross(points[4], meet), 'yellow');
    line(cross(points[5], meet), 'red');
    points.forEach((q, i) => {
      g.fillStyle = i === 4 ? 'yellow' : i === 5 ? 'red' : 'cyan';
      g.beginPath();
      g.arc(q[0], q[1], Math.max(4, canvas.width / 200), 0, 7);
      g.fill();
    });
  }

  async function analyze(source, width, height) {
    const mine = ++job, scale = Math.min(1, 1280 / width);
    base.width = canvas.width = Math.round(width * scale);
    base.height = canvas.height = Math.round(height * scale);
    base.getContext('2d').drawImage(source, 0, 0, base.width, base.height);
    points = [];
    draw();
    info.textContent = 'Scanning the field…';
    const question = 'Reply ONLY JSON. Points are [x,y] from 0 to 1000 across width and height: ' +
      '{"line1":[[x,y],[x,y]],"line2":[[x,y],[x,y]],"defender":[x,y],"attacker":[x,y]}. ' +
      'line1,line2: two far-apart points on each of two different painted pitch lines parallel to the goal line. ' +
      'defender: feet of the defending outfield player nearest that goal line, not the keeper. ' +
      'attacker: feet of the attacker nearest it.';
    try {
      const response = await fetch(API, { method: 'POST', body: JSON.stringify({
        code: document.querySelector('#report input[type=password]').value,
        question: question, image: base.toDataURL('image/jpeg', .85).split(',')[1] }) });
      const result = await response.json();
      if (mine !== job) return;
      if (result.error) throw new Error(result.error);
      const found = JSON.parse(result.answer.match(/\{[\s\S]*\}/)[0]);
      const list = [...found.line1, ...found.line2, found.defender, found.attacker];
      if (list.length !== 6 || list.some(q => !Array.isArray(q) || !q.every(Number.isFinite))) throw new Error('unclear answer');
      points = list.map(q => [q[0] * canvas.width / 1000, q[1] * canvas.height / 1000, 1]);
      draw();
      info.textContent = 'AI estimate. Check that every dot is in the right place and move any that are wrong. ' +
        'Judge at the moment the ball is played.';
    } catch (e) {
      if (mine === job) info.textContent = 'Could not scan: ' + e.message;
    }
  }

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
  canvas.onclick = e => {
    if (pick.value === '' || points.length < 6) return;
    const r = canvas.getBoundingClientRect();
    points[pick.value] = [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height, 1];
    draw();
  };
})();
