(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const stop = document.getElementById('stop');
  const choice = document.createElement('select');
  choice.innerHTML = '<option value="0">Auto-save parts: Off</option>' +
    '<option value="drive">Save to Google Drive every minute</option>';
  choice.style.cssText = 'display:block;margin-top:.6rem;padding:.5rem;font-size:1rem';
  const info = document.createElement('p');
  stop.after(choice, info);

  let part = null, timer, seconds = 0, number = 0, began = 0;
  let queue = Promise.resolve(), waiting = 0, sent = 0, kept = 0, reason = '';

  function show() {
    info.textContent = 'Drive: ' + sent + ' saved, ' + waiting + ' uploading' +
      (kept ? ', ' + kept + ' kept in Downloads (' + reason + ')' : '');
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const toBase64 = blob => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.slice(reader.result.indexOf('base64,') + 7));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });

  async function upload(blob, name) {
    try {
      const response = await fetch(API, { method: 'POST', body: JSON.stringify({
        action: 'upload', code: document.querySelector('#report input[type=password]').value,
        name: name, type: blob.type, video: await toBase64(blob) }) });
      const result = await response.json();
      if (!result.saved) throw new Error(result.error || 'upload failed');
      sent++;
    } catch (e) {
      kept++;
      reason = e.message;
      download(blob, name);
    }
    waiting--;
    show();
  }

  function startPart(stream, type) {
    const chunks = [], n = ++number;
    part = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 900000, audioBitsPerSecond: 64000 });
    part.ondataavailable = e => chunks.push(e.data);
    part.onstop = () => {
      const blob = new Blob(chunks, { type: type });
      const name = 'fva-' + began + '-part' + n + (type.includes('mp4') ? '.mp4' : '.webm');
      waiting++;
      show();
      queue = queue.then(() => upload(blob, name));
    };
    part.start(1000);
  }
  const endPart = () => { if (part && part.state !== 'inactive') part.stop(); };

  window.addEventListener('beforeunload', e => { if (waiting) e.preventDefault(); });

  new MutationObserver(() => {
    if (!stop.disabled && !timer && choice.value === 'drive') {
      const stream = recorder.stream, type = recorder.mimeType;
      seconds = 0; number = 0; sent = 0; kept = 0; began = Date.now();
      choice.disabled = true;
      startPart(stream, type);
      recorder.addEventListener('pause', () => part.state === 'recording' && part.pause());
      recorder.addEventListener('resume', () => part.state === 'paused' && part.resume());
      timer = setInterval(() => {
        if (recorder.state === 'recording' && ++seconds >= 60) {
          seconds = 0;
          endPart();
          startPart(stream, type);
        }
      }, 1000);
    } else if (stop.disabled && timer) {
      clearInterval(timer);
      timer = null;
      endPart();
      choice.disabled = false;
    }
  }).observe(stop, { attributes: true, attributeFilter: ['disabled'] });
})();
