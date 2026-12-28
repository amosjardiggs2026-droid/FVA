(function () {
  const section = [...document.querySelectorAll('h2')].find(h => h.textContent === 'Offside check').parentElement;
  const canvas = section.querySelector('canvas'), g = canvas.getContext('2d');
  const button = Object.assign(document.createElement('button'), { textContent: '🧍 Find body parts' });
  const info = document.createElement('p');
  canvas.after(button, info);

  // Remember the clean picture and the dot positions each time the offside tool draws.
  let clean = null, dots = [];
  const image = g.drawImage.bind(g), arc = g.arc.bind(g);
  g.drawImage = (...a) => { clean = a[0]; dots = []; image(...a); };
  g.arc = (...a) => { dots.push([a[0], a[1]]); arc(...a); };

  const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  let loading;
  function detector() {
    loading = loading || (async () => {
      const vision = await import(LIB + '/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks(LIB + '/wasm');
      return vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task' },
        runningMode: 'IMAGE', numPoses: 3, minPoseDetectionConfidence: .3
      });
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  // Head, shoulders, hips, knees, ankles, heels, toes. Arms and hands are left out.
  const PARTS = [0, 7, 8, 11, 12, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];

  function find(pose, foot, colour) {
    // Cut out the area above the foot dot and enlarge it.
    const h = clean.height * .45, w = h * .75;
    const x = foot[0] - w / 2, y = foot[1] - h * .85;
    const crop = document.createElement('canvas');
    crop.width = 576;
    crop.height = 768;
    crop.getContext('2d').drawImage(clean, x, y, w, h, 0, 0, 576, 768);
    const people = pose.detect(crop).landmarks.map(marks => marks.map(m => [x + m.x * w, y + m.y * h]));
    if (!people.length) return false;
    const gap = person => Math.min(...[27, 28, 29, 30, 31, 32].map(i => Math.hypot(person[i][0] - foot[0], person[i][1] - foot[1])));
    people.sort((a, b) => gap(a) - gap(b));
    if (gap(people[0]) > h * .25) return false;
    const size = Math.max(3, canvas.width / 220);
    g.fillStyle = colour;
    PARTS.forEach(i => g.fillRect(people[0][i][0] - size / 2, people[0][i][1] - size / 2, size, size));
    return true;
  }

  button.onclick = async () => {
    if (!clean || dots.length < 6) { info.textContent = 'Choose a picture first.'; return; }
    button.disabled = true;
    info.textContent = 'Loading body detection. The first time uses extra data…';
    try {
      const pose = await detector();
      const defender = find(pose, dots[4], 'yellow');
      const attacker = find(pose, dots[5], 'red');
      info.textContent = 'Defender: ' + (defender ? 'body found' : 'not found') +
        '. Attacker: ' + (attacker ? 'body found' : 'not found') + '.';
    } catch (e) {
      info.textContent = 'Body detection error: ' + e.message;
    }
    button.disabled = false;
  };
})();
