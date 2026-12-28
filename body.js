(function () {
  const section = [...document.querySelectorAll('h2')].find(h => h.textContent === 'Offside check').parentElement;
  const canvas = section.querySelector('canvas'), g = canvas.getContext('2d');
  const inputs = section.querySelectorAll('input');
  const attShirt = inputs[1], hasBall = inputs[4];
  const button = Object.assign(document.createElement('button'), { textContent: '🦴 Show skeletons' });
  const info = document.createElement('p');
  canvas.after(button, info);

  // Put the coloured bodies on the picture, under the offside lines and dots.
  let clean = null, layer = null, picture = 0;
  const image = g.drawImage.bind(g);
  g.drawImage = (...a) => { clean = a[0]; image(...a); if (layer) image(layer, 0, 0); };
  const forget = () => { layer = null; picture++; info.textContent = ''; };
  section.addEventListener('change', e => { if (e.target.type === 'file') forget(); }, true);
  section.addEventListener('click', e => { if (e.target.textContent === 'Use paused video picture') forget(); }, true);

  let loading;
  const script = src => new Promise((done, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = done;
    s.onerror = () => { s.remove(); fail(new Error('could not load the body tool')); };
    document.head.append(s);
  });
  function load() {
    loading = loading || (async () => {
      await script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
      await script('https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js');
      return poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
        modelType: poseDetection.movenet.modelType.MULTIPOSE_LIGHTNING,
        enableSmoothing: false, multiPoseMaxDimension: 512, minPoseScore: .15
      });
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  const seen = k => k.score > .2;
  const middle = (p, ids) => [ids.reduce((s, i) => s + p[i].x, 0) / ids.length, ids.reduce((s, i) => s + p[i].y, 0) / ids.length];
  const torso = p => Math.hypot(...middle(p, [5, 6]).map((v, i) => v - middle(p, [11, 12])[i]));

  // A human needs shoulders, hips and at least one leg. Hidden hands are allowed.
  const human = p => [5, 6].some(i => seen(p[i])) && [11, 12].some(i => seen(p[i])) && [13, 14, 15, 16].some(i => seen(p[i]));

  // Seen from behind, the two hips can be swapped. Swap them back so the thighs do not cross.
  function uncross(p) {
    const d = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
    if (d(11, 13) + d(12, 14) > d(12, 13) + d(11, 14)) [p[11], p[12]] = [p[12], p[11]];
  }

  async function findPeople(detector, photo) {
    const W = photo.width, H = photo.height, all = [];
    const areas = [[0, 0, 1, 1], [0, 0, .6, .6], [.4, 0, .6, .6], [0, .4, .6, .6], [.4, .4, .6, .6], [.2, .2, .6, .6]];
    for (const [ax, ay, aw, ah] of areas) {
      const piece = document.createElement('canvas');
      piece.width = Math.round(aw * W);
      piece.height = Math.round(ah * H);
      piece.getContext('2d').drawImage(photo, ax * W, ay * H, aw * W, ah * H, 0, 0, piece.width, piece.height);
      for (const pose of await detector.estimatePoses(piece)) {
        const p = pose.keypoints.map(k => ({ x: k.x + ax * W, y: k.y + ay * H, score: k.score }));
        uncross(p);
        if (human(p)) all.push({ p, score: p.reduce((s, k) => s + k.score, 0) });
      }
    }
    all.sort((a, b) => b.score - a.score);
    const kept = [];
    for (const a of all) {
      const ca = middle(a.p, [5, 6, 11, 12]);
      const same = kept.some(b => {
        const cb = middle(b.p, [5, 6, 11, 12]);
        return Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) < Math.max(torso(a.p), torso(b.p)) * .7;
      });
      if (!same) kept.push(a);
    }
    return kept.map(k => k.p);
  }

  function shirt(p) {
    const c = clean.getContext('2d'), colours = [[], [], []];
    const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    for (let u = .25; u <= .75; u += .1) {
      for (let v = .2; v <= .7; v += .1) {
        const q = mix(mix(p[5], p[6], u), mix(p[11], p[12], u), v);
        const d = c.getImageData(q.x, q.y, 1, 1).data;
        for (let i = 0; i < 3; i++) colours[i].push(d[i]);
      }
    }
    return colours.map(list => list.sort((a, b) => a - b)[list.length >> 1]);
  }

  const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

  function rgb(name) {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = 'darkblue';
    c.fillStyle = name.replace(/\s/g, '').toLowerCase();
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }

  // Group players by jersey colour. The group nearest the attacking colour is red.
  function teams(people) {
    const groups = [];
    people.forEach((p, i) => {
      const colour = shirt(p);
      const near = groups.find(x => gap(colour, x.colour) < 90);
      if (near) near.players.push(i);
      else groups.push({ colour, players: [i] });
    });
    groups.sort((a, b) => b.players.length - a.players.length);
    const wanted = rgb(attShirt.value);
    if (groups[1] && gap(groups[1].colour, wanted) < gap(groups[0].colour, wanted)) {
      [groups[0], groups[1]] = [groups[1], groups[0]];
    }
    const result = [];
    groups.forEach((x, n) => x.players.forEach(i => result[i] = ['#e31414', '#1450ff', '#ffb400'][Math.min(n, 2)]));
    return result;
  }

  const LIMBS = [[5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16]];
  const BONES = [[5, 6], [5, 11], [6, 12], [11, 12], ...LIMBS];

  function path(o, p, pairs) {
    o.beginPath();
    pairs.forEach(([a, b]) => { if (seen(p[a]) && seen(p[b])) { o.moveTo(p[a].x, p[a].y); o.lineTo(p[b].x, p[b].y); } });
    o.stroke();
  }

  function paint(o, p, colour) {
    const t = Math.max(12, torso(p));
    o.lineCap = o.lineJoin = 'round';
    o.strokeStyle = o.fillStyle = colour;
    o.lineWidth = t * .28;
    path(o, p, LIMBS);
    o.beginPath();
    [5, 6, 12, 11].forEach((i, n) => n ? o.lineTo(p[i].x, p[i].y) : o.moveTo(p[i].x, p[i].y));
    o.closePath();
    o.fill();
    o.stroke();
    const neck = middle(p, [5, 6]);
    const hips = middle(p, [11, 12]);
    const head = [neck[0] + (neck[0] - hips[0]) * .4, neck[1] + (neck[1] - hips[1]) * .4];
    o.beginPath();
    o.arc(head[0], head[1], t * .24, 0, 7);
    o.fill();
  }

  function bones(o, p) {
    o.strokeStyle = 'white';
    o.lineWidth = Math.max(2, torso(p) * .05);
    path(o, p, BONES);
  }

  button.onclick = async () => {
    if (!clean || !clean.width) { info.textContent = 'Choose a picture first.'; return; }
    const mine = picture;
    button.disabled = true;
    info.textContent = 'Please wait. Finding players. The first time uses extra data…';
    try {
      const people = await findPeople(await load(), clean);
      if (mine !== picture) return;
      const colour = teams(people);
      const sheet = () => Object.assign(document.createElement('canvas'), { width: clean.width, height: clean.height });
      const bodies = sheet(), out = sheet(), o = out.getContext('2d');
      people.forEach((p, i) => paint(bodies.getContext('2d'), p, colour[i]));
      o.globalAlpha = .75;
      o.drawImage(bodies, 0, 0);
      o.globalAlpha = 1;
      people.forEach(p => bones(o, p));
      layer = out;
      hasBall.onchange();
      info.textContent = 'People found: ' + people.length + '. Red = attacking team. Blue = other team. Orange = anyone else.';
    } catch (e) {
      info.textContent = 'Body detection error: ' + e.message;
    } finally {
      button.disabled = false;
    }
  };
})();
