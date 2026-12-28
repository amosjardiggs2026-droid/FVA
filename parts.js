(function () {
  const stop = document.getElementById('stop');
  const choice = document.createElement('select');
  choice.innerHTML = '<option value="0">Auto-save parts: Off</option>' +
    '<option value="60">Save every 1 minute</option><option value="300">Save every 5 minutes</option>';
  choice.style.cssText = 'display:block;margin-top:.6rem;padding:.5rem;font-size:1rem';
  stop.after(choice);

  let part = null, timer, seconds = 0, number = 0, began = '';

  function startPart(stream, type) {
    const chunks = [], n = ++number;
    part = new MediaRecorder(stream, { mimeType: type });
    part.ondataavailable = e => chunks.push(e.data);
    part.onstop = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(chunks, { type: type }));
      a.download = 'fva-' + began + '-part' + n + (type.includes('mp4') ? '.mp4' : '.webm');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    part.start(1000);
  }
  const endPart = () => { if (part && part.state !== 'inactive') part.stop(); };

  new MutationObserver(() => {
    const length = Number(choice.value);
    if (!stop.disabled && !timer && length) {
      const stream = recorder.stream, type = recorder.mimeType;
      seconds = 0; number = 0; began = Date.now();
      choice.disabled = true;
      startPart(stream, type);
      recorder.addEventListener('pause', () => part.state === 'recording' && part.pause());
      recorder.addEventListener('resume', () => part.state === 'paused' && part.resume());
      timer = setInterval(() => {
        if (recorder.state === 'recording' && ++seconds >= length) {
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
