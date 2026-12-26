(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const report = document.getElementById('report');
  const button = Object.assign(document.createElement('button'), { textContent: 'Analyze whole video' });
  const list = document.createElement('div');
  report.append(button, list);

  const wait = ms => new Promise(done => setTimeout(done, ms));
  const goTo = time => new Promise(done => {
    p.addEventListener('seeked', done, { once: true });
    p.currentTime = time;
    setTimeout(done, 3000);
  });

  async function ask(image) {
    const code = report.querySelector('input[type=password]').value;
    const response = await fetch(API, { method: 'POST', body: JSON.stringify({
      code: code, image: image, question: 'Describe this moment in two short sentences.' }) });
    return response.json();
  }

  button.onclick = async function () {
    if (!p.videoWidth || !isFinite(p.duration)) { list.textContent = 'Record a video first.'; return; }
    halt();
    button.disabled = true;
    list.textContent = '';
    const video = p.src;
    const count = Math.min(6, Math.max(1, Math.ceil(p.duration / 5)));
    try {
      for (let i = 0; i < count && p.src === video; i++) {
        const time = (i + .5) * p.duration / count;
        const line = document.createElement('p');
        line.textContent = time.toFixed(1) + ' s: analyzing…';
        list.append(line);
        await goTo(time);
        const c = document.createElement('canvas');
        c.width = Math.min(768, p.videoWidth);
        c.height = c.width * p.videoHeight / p.videoWidth;
        c.getContext('2d').drawImage(p, 0, 0, c.width, c.height);
        const image = c.toDataURL('image/jpeg', .7).split(',')[1];

        let result = await ask(image);
        for (let retry = 0; retry < 2 && /429/.test(result.error || ''); retry++) {
          line.textContent = time.toFixed(1) + ' s: free limit reached, waiting 30 seconds…';
          await wait(30000);
          result = await ask(image);
        }
        if (result.error) { line.textContent = 'Stopped: ' + result.error; break; }
        line.textContent = '▶ ' + time.toFixed(1) + ' s: ' + result.answer.replace(/\*\*|#/g, '');
        line.style.cursor = 'pointer';
        line.onclick = () => { if (p.src === video) { halt(); p.currentTime = time; } };
      }
    } catch (e) {
      list.append('Error: ' + e.message);
    }
    button.disabled = false;
  };
})();
