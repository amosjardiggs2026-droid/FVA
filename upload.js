(function () {
  const report = document.getElementById('report');
  const stop = document.getElementById('stop');

  // Sport selector
  const mode = document.createElement('select');
  mode.innerHTML = '<option value="">Mode: General</option><option value="football">Football</option>' +
    '<option value="basketball">Basketball</option><option value="tennis">Tennis</option>' +
    '<option value="security">Security</option>';
  mode.style.cssText = 'display:block;width:100%;padding:.6rem;margin-bottom:.5rem;font-size:1rem';
  report.querySelector('h2').after(mode);

  // Send the chosen mode with every picture
  const send = window.fetch.bind(window);
  window.fetch = function (url, options) {
    if (mode.value && options && typeof options.body === 'string') {
      try {
        const data = JSON.parse(options.body);
        if (data.image) {
          data.mode = mode.value;
          options = Object.assign({}, options, { body: JSON.stringify(data) });
        }
      } catch (e) {}
    }
    return send(url, options);
  };

  // Upload a video from the tablet
  const label = document.createElement('label');
  label.textContent = '📁 Upload video: ';
  label.style.cssText = 'display:block;margin-top:.8rem;font-weight:600';
  const pick = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*' });
  label.append(pick);
  stop.after(label);

  pick.onchange = function () {
    const file = pick.files[0];
    const status = document.getElementById('status');
    if (!file) return;
    if (!stop.disabled) { status.textContent = 'Stop recording first.'; return; }
    halt();
    z = 1; ox = .5; oy = .5;
    applyZoom();
    p.onerror = () => { status.textContent = 'This video format cannot be played here.'; };
    p.src = URL.createObjectURL(file);
    document.getElementById('save').href = p.src;
    document.getElementById('save').download = file.name;
    document.getElementById('live').hidden = true;
    document.getElementById('player').hidden = false;
    status.textContent = 'Loaded: ' + file.name;
    pick.value = '';
  };
})();
