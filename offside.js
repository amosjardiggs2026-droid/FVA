(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const box = document.createElement('div');
  box.innerHTML = '<h2>Offside check</h2>' +
    '<p>Defending shirt colour: <input placeholder="automatic" size="10"> ' +
    'Attacking shirt colour: <input placeholder="automatic" size="10"> ' +
    'Shirt number to check: <input value="9" size="3"></p>' +
    '<label>Photo: <input type="file" accept="image/*"></label> <button>Use paused video picture</button>' +
    '<p></p><canvas width="0" height="0" style="width:100%;touch-action:none"></canvas>' +
    '<p style="font-size:1.2rem;font-weight:700"></p>' +
    '<label><input type="checkbox"> The ball is in this picture</label><br>' +
    '<button>🔊 Say result</button> <button>📷 Save picture</button>';
  document.getElementById('stop').parentElement.append(box);

  const [def, att, num, file, hasBall] = box.querySelectorAll('input');
  const [use, say, keep] = box.querySelectorAll('button');
  const texts = box.querySelectorAll('p'), info = texts[1], verdict = texts[2];
  const canvas = box.querySelector('canvas');
  const g = canvas.getContext('2d'), base = document.createElement('canvas');
  const colours = ['orange', 'orange', 'magenta', 'magenta', 'yellow', 'red', 'white'];
  const help = 'Check every dot: ORANGE on a white line that runs like the goal line, PINK on the GOAL LINE ' +
    '(nearer the goal), YELLOW on the second-last defender’s feet, RED on the attacker’s feet, WHITE on the ball.';
  let points = [], held = -1, job = 0;

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (l, q) => l[0] * q[0] + l[1] * q[1] + l[2] * q[2];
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

  // How far point q is past the line, towards the goal (negative = behind it).
  function past(l, q) {
    const goal = [(points[2][0] + points[3][0]) / 2, (points[2][1] + points[3][1]) / 2, 1];
    return dot(l, q) * Math.sign(dot(l, goal)) / Math.hypot(l[0], l[1]);
  }

  function draw() {
    g.drawImage(base, 0, 0);
    verdict.textContent = '';
    if (points.length < 7) return;
    const first = cross(points[0], points[1]), second = cross(points[2], points[3]);
    const meet = cross(first, second);
    const defender = cross(points[4], meet);
    line(first, 'orange');
    line(second, 'magenta');
    line(defender, 'yellow');
    line(cross(points[5], meet), 'red');
    if (hasBall.checked) line(cross(points[6], meet), 'white');
    points.forEach((q, i) => {
      if (i === 6 && !hasBall.checked) return;
      g.fillStyle = colours[i];
      g.strokeStyle = 'black';
      g.beginPath();
      g.arc(q[0], q[1], canvas.width / 90, 0, 7);
      g.fill();
      g.stroke();
    });

    const who = 'Number ' + (num.value || '?');
    const close = canvas.width / 150;
    const overDefender = past(defender, points[5]);
    const overBall = hasBall.checked ? past(cross(points[6], meet), points[5]) : null;
    let text;
    if (overDefender < -close) text = who + ' is NOT offside: behind the defender.';
    else if (overBall !== null && overBall < -close) text = who + ' is NOT offside: behind the ball.';
    else if (overDefender <= close || (overBall !== null && overBall <= close)) text = 'TOO CLOSE TO CALL for ' + who + '. Level is not offside.';
    else if (overBall === null) text = who + ' is past the defender. The ball is needed to decide.';
    else text = who + ' is in an OFFSIDE POSITION: past the defender and the ball.';
    verdict.textContent = 'If the dots are right: ' + text;
  }

  async function analyze(source, width, height) {
    const mine = ++job, scale = Math.min(1, 1280 / width);
    const W = base.width = canvas.width = Math.round(width * scale);
    const H = base.height = canvas.height = Math.round(height * scale);
    base.getContext('2d').drawImage(source, 0, 0, W, H);
    points = [];
    def.value = att.value = '';
    draw();
    info.textContent = 'Scanning the field…';
    const question = 'Reply ONLY JSON. Points are [x,y] from 0 to 1000 across width and height: ' +
      '{"defendingColour":"name","attackingColour":"name",' +
      '"line1":[[x,y],[x,y]],"line2":[[x,y],[x,y]],"defender":[x,y],"attacker":[x,y],"ball":[x,y] or null}. ' +
      'First work out the teams from the picture. The defending team is the one protecting the visible goal ' +
      '(its goalkeeper stands there); the attacking team is the other one. Give each team\'s outfield shirt ' +
      'colour as one CSS colour name without spaces, such as red, white, lightblue or darkblue. ' +
      'line2 is the white GOAL LINE that the goalposts stand on. line1 is another white painted line parallel ' +
      'to it, farther from the goal. Both points of a line must lie on the paint, far apart. ' +
      'defender: feet of the defending outfield player nearest the goal line. ' +
      'attacker: feet of the attacking player number ' + num.value + '. ' +
      'ball: the bottom of the ball, or null if no ball is visible.';
    let found = null, ball = null, problem = '';
    try {
      const response = await fetch(API, { method: 'POST', body: JSON.stringify({
        code: document.querySelector('#report input[type=password]').value,
        question: question, image: base.toDataURL('image/jpeg', .85).split(',')[1] }) });
      const result = await response.json();
      if (result.error) throw new Error(result.error);
      const data = JSON.parse(result.answer.match(/\{[\s\S]*\}/)[0]);
      if (mine !== job) return;
      def.value = data.defendingColour || '';
      att.value = data.attackingColour || '';
      const good = q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite);
      const list = [...data.line1, ...data.line2, data.defender, data.attacker];
      if (list.length !== 6 || !list.every(good)) throw new Error('unclear answer');
      const place = q => [q[0] * W / 1000, q[1] * H / 1000, 1];
      found = list.map(place);
      if (good(data.ball)) ball = place(data.ball);
    } catch (e) { problem = e.message; }
    if (mine !== job) return;
    points = found || [[.3, .3], [.3, .7], [.7, .3], [.7, .7], [.4, .5], [.6, .5]].map(q => [q[0] * W, q[1] * H, 1]);
    points.push(ball || [W / 2, H * .85, 1]);
    hasBall.checked = !!ball;
    info.textContent = (found ? 'AI estimate. ' : 'AI could not scan (' + problem + '). ') + help;
    draw();
  }

  const at = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height, 1];
  };
  canvas.onpointerdown = e => {
    const q = at(e);
    const far = points.map((d, i) => i === 6 && !hasBall.checked ? Infinity : Math.hypot(d[0] - q[0], d[1] - q[1]));
    held = far.indexOf(Math.min(...far));
    if (far[held] > canvas.width / 12) held = -1;
    else canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => { if (held >= 0) { points[held] = at(e); draw(); } };
  canvas.onpointerup = canvas.onpointercancel = () => { held = -1; };
  hasBall.onchange = draw;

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
  say.onclick = () => {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(verdict.textContent || 'No result yet.'));
  };
  keep.onclick = () => {
    if (!points.length) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/jpeg', .9);
    a.download = 'fva-offside.jpg';
    a.click();
  };
})();
