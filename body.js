(function () {
  const section = [...document.querySelectorAll('h2')].find(h => h.textContent === 'Offside check').parentElement;
  const canvas = section.querySelector('canvas'), g = canvas.getContext('2d');
  const inputs = section.querySelectorAll('input');
  const defShirt = inputs[0], attShirt = inputs[1], hasBall = inputs[4];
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

  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODELS = 'https://storage.googleapis.com/mediapipe-models/';
  let loading;
  function load() {
    loading = loading || (async () => {
      const vision = await import(LIB + '/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks(LIB + '/wasm');
      const people = await vision.ObjectDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODELS + 'object_detector/efficientdet_lite2/float32/1/efficientdet_lite2.tflite' },
        runningMode: 'IMAGE', categoryAllowlist: ['person'], scoreThreshold: .3
      });
      const pose = await vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODELS + 'pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task' },
        runningMode: 'IMAGE', numPoses: 2, minPoseDetectionConfidence: .3, outputSegmentationMasks: true
      });
      return { people, pose };
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  function sheet(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  // Look at the whole picture, then at four closer pieces to catch small players.
  function findPlayers(detector) {
    const W = clean.width, H = clean.height, found = [];
    const areas = [[0, 0, 1, 1], [0, 0, .6, .6], [.4, 0, .6, .6], [0, .4, .6, .6], [.4, .4, .6, .6]];
    for (const [ax, ay, aw, ah] of areas) {
      const piece = sheet(aw * W, ah * H);
      piece.getContext('2d').drawImage(clean, ax * W, ay * H, aw * W, ah * H, 0, 0, piece.width, piece.height);
      for (const d of detector.detect(piece).detections) {
        const b = d.boundingBox;
        found.push({ x: ax * W + b.originX, y: ay * H + b.originY, w: b.width, h: b.height, score: d.categories[0].score });
      }
    }
    found.sort((a, b) => b.score - a.score);
    const kept = [];
    for (const a of found) {
      const same = kept.some(b => {
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (w <= 0 || h <= 0) return false;
        const both = w * h;
        return both / (a.w * a.h + b.w * b.h - both) > .5 || both / Math.min(a.w * a.h, b.w * b.h) > .8;
      });
      if (!same) kept.push(a);
    }
    return kept;
  }

  function rgb(name, spare) {
    const c = sheet(1, 1).getContext('2d');
    c.fillStyle = spare;
    c.fillStyle = name.replace(/\s/g, '').toLowerCase();
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }

  // Read the shirt colour and decide the team.
  function team(crop, marks) {
    const c = crop.getContext('2d'), seen = [[], [], []];
    const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    for (let u = .25; u <= .75; u += .1) {
      for (let v = .2; v <= .7; v += .1) {
        const q = mix(mix(marks[11], marks[12], u), mix(marks[23], marks[24], u), v);
        const d = c.getImageData(q.x * crop.width, q.y * crop.height, 1, 1).data;
        for (let i = 0; i < 3; i++) seen[i].push(d[i]);
      }
    }
    const shirt = seen.map(list => list.sort((a, b) => a - b)[list.length >> 1]);
    const gap = other => Math.hypot(...shirt.map((v, i) => v - other[i]));
    const toDef = gap(rgb(defShirt.value, 'lightblue')), toAtt = gap(rgb(attShirt.value, 'darkblue'));
    if (Math.min(toDef, toAtt) > 140) return [0, 190, 80];
    return toAtt < toDef ? [230, 20, 20] : [20, 80, 255];
  }

  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32]];
  const JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];

  function paint(pose, box, out, done) {
    const x = box.x - box.w * .15, y = box.y - box.h * .1, w = box.w * 1.3, h = box.h * 1.2;
    const crop = sheet(512 * w / h, 512);
    crop.getContext('2d').drawImage(clean, x, y, w, h, 0, 0, crop.width, crop.height);
    const result = pose.detect(crop);
    const masks = result.segmentationMasks || [];
    try {
      const off = m => Math.hypot((m[11].x + m[12].x + m[23].x + m[24].x) / 4 - .5,
        (m[11].y + m[12].y + m[23].y + m[24].y) / 4 - .45);
      let best = -1;
      result.landmarks.forEach((m, i) => { if (best < 0 || off(m) < off(result.landmarks[best])) best = i; });
      if (best < 0) return false;
      const marks = result.landmarks[best];
      const at = i => [x + marks[i].x * w, y + marks[i].y * h];
      const hip = [(at(23)[0] + at(24)[0]) / 2, (at(23)[1] + at(24)[1]) / 2];
      if (done.some(d => Math.hypot(d[0] - hip[0], d[1] - hip[1]) < box.h * .12)) return true;
      done.push(hip);
      const colour = team(crop, marks);
      const o = out.getContext('2d');
      if (masks[best]) {
        const values = masks[best].getAsFloat32Array();
        const body = sheet(masks[best].width, masks[best].height);
        const data = new ImageData(body.width, body.height);
        values.forEach((v, i) => { if (v > .5) data.data.set([...colour, 210], i * 4); });
        body.getContext('2d').putImageData(data, 0, 0);
        o.drawImage(body, x, y, w, h);
      }
      o.lineCap = 'round';
      o.strokeStyle = o.fillStyle = 'white';
      o.lineWidth = Math.max(2, box.h / 60);
      o.beginPath();
      BONES.forEach(([a, b]) => { o.moveTo(...at(a)); o.lineTo(...at(b)); });
      o.moveTo(...at(0));
      o.lineTo((at(11)[0] + at(12)[0]) / 2, (at(11)[1] + at(12)[1]) / 2);
      o.stroke();
      JOINTS.forEach(i => { o.beginPath(); o.arc(...at(i), o.lineWidth * .9, 0, 7); o.fill(); });
      return true;
    } finally {
      masks.forEach(m => m.close());
    }
  }

  button.onclick = async () => {
    if (!clean || !clean.width) { info.textContent = 'Choose a picture first.'; return; }
    const mine = picture;
    button.disabled = true;
    info.textContent = 'Please wait. Finding players. The first time uses extra data…';
    try {
      const tools = await load();
      await new Promise(r => setTimeout(r, 50));
      if (mine !== picture) return;
      const out = sheet(clean.width, clean.height), done = [];
      let missed = 0;
      findPlayers(tools.people).forEach(box => { if (!paint(tools.pose, box, out, done)) missed++; });
      layer = out;
      hasBall.onchange();
      info.textContent = 'Red = attacking team. Blue = defending team. Green = other shirt. Players drawn: ' +
        done.length + '. Missed: ' + missed + '.';
    } catch (e) {
      info.textContent = 'Body detection error: ' + e.message;
    } finally {
      button.disabled = false;
    }
  };
})();
