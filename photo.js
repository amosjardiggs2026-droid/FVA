(function () {
  const stop = document.getElementById('stop');
  const status = document.getElementById('status');
  const label = document.createElement('label');
  label.textContent = '🖼 Upload photo: ';
  label.style.cssText = 'display:block;margin-top:.8rem;font-weight:600';
  const pick = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  label.append(pick);
  stop.after(label);

  pick.onchange = function () {
    const file = pick.files[0];
    if (!file) return;
    if (!stop.disabled) { status.textContent = 'Stop recording first.'; return; }
    const image = new Image();
    image.onerror = () => { status.textContent = 'This photo format cannot be opened here.'; };
    image.onload = () => {
      halt();
      status.textContent = 'Preparing photo…';
      const c = document.createElement('canvas');
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      c.width = Math.round(image.width * scale / 2) * 2;
      c.height = Math.round(image.height * scale / 2) * 2;
      const g = c.getContext('2d');
      const paint = () => g.drawImage(image, 0, 0, c.width, c.height);
      paint();

      // Turn the photo into a very short video so all the tools work on it.
      const recording = new MediaRecorder(c.captureStream(10), { videoBitsPerSecond: 6000000 });
      const chunks = [];
      const painter = setInterval(paint, 100);
      recording.ondataavailable = e => chunks.push(e.data);
      recording.onstop = () => {
        clearInterval(painter);
        z = 1; ox = .5; oy = .5;
        applyZoom();
        p.src = URL.createObjectURL(new Blob(chunks, { type: recording.mimeType }));
        document.getElementById('save').href = p.src;
        document.getElementById('save').download = 'fva-photo' + (recording.mimeType.includes('mp4') ? '.mp4' : '.webm');
        document.getElementById('live').hidden = true;
        document.getElementById('player').hidden = false;
        status.textContent = 'Photo loaded: ' + file.name;
        URL.revokeObjectURL(image.src);
      };
      recording.start();
      setTimeout(() => recording.stop(), 1500);
    };
    image.src = URL.createObjectURL(file);
    pick.value = '';
  };
})();
