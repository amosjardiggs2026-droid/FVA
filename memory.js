(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzWTsD8anAXQnzbVoIQ-ov2pHoB49JpDLm9bBUXJ2P7EeuTPOy4Xt0mbzhLxNhMidP7/exec';
  const report = document.getElementById('report');
  const answer = document.getElementById('answer');
  const save = Object.assign(document.createElement('button'), { textContent: '💾 Save report' });
  const words = Object.assign(document.createElement('input'), { placeholder: 'Search saved reports, e.g. mug' });
  const search = Object.assign(document.createElement('button'), { textContent: '🔎 Search' });
  const box = document.createElement('div');
  words.style.cssText = 'display:block;width:100%;box-sizing:border-box;padding:.6rem;margin:.8rem 0 .3rem';
  report.append(save, words, search, box);

  const saved = new Set();
  let video = '', recording = '';

  async function send(body) {
    body.code = report.querySelector('input[type=password]').value;
    const response = await fetch(API, { method: 'POST', body: JSON.stringify(body) });
    const result = await response.json();
    if (result.error) throw new Error(result.error);
    return result;
  }
  const show = text => box.append(Object.assign(document.createElement('p'), { textContent: text }));

  save.onclick = async function () {
    if (p.src !== video) { video = p.src; recording = 'Recording ' + new Date().toLocaleString(); saved.clear(); }
    const items = [];
    const asked = report.querySelector('input:not([type=password])').value;
    const single = answer.textContent.match(/^At ([\d.]+) s:\s*([\s\S]+)/);
    if (single) items.push({ time: single[1], question: asked, text: single[2] });
    report.querySelectorAll('p').forEach(line => {
      const found = line.textContent.match(/^▶ ([\d.]+) s: ([\s\S]+)/);
      if (found) items.push({ time: found[1], question: 'Whole video', text: found[2] });
    });
    const fresh = items.filter(i => !saved.has(i.time + i.text));
    box.textContent = '';
    if (!fresh.length) { show('Nothing new to save.'); return; }
    save.disabled = true;
    try {
      const result = await send({ action: 'save', recording: recording, items: fresh });
      fresh.forEach(i => saved.add(i.time + i.text));
      show('Saved ' + result.saved + ' report(s).');
    } catch (e) { show('Error: ' + e.message); }
    save.disabled = false;
  };

  search.onclick = async function () {
    box.textContent = 'Searching…';
    try {
      const result = await send({ action: 'search', words: words.value });
      box.textContent = '';
      if (!result.results.length) show('Nothing found.');
      result.results.forEach(r => show('• ' + r.recording + ', at ' + r.seconds + ' s: ' + r.text));
    } catch (e) { box.textContent = 'Error: ' + e.message; }
  };
})();
