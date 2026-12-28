(function () {
  const style = document.createElement('style');
  style.textContent =
    '#robot{position:fixed;inset:0;z-index:99;display:none;flex-direction:column;align-items:center;' +
    'justify-content:center;background:rgba(255,255,255,.75);color:#12306b;font-weight:700;pointer-events:none}' +
    '#robot span{font-size:6rem;animation:look 1.2s ease-in-out infinite alternate}' +
    '@keyframes look{from{transform:translateX(-60px) rotate(-20deg)}to{transform:translateX(60px) rotate(20deg)}}' +
    '#report #answer,#report div p,p[style*="1.2rem"]{font-size:12pt!important;font-weight:700!important;color:#12306b}';
  const robot = document.createElement('div');
  robot.id = 'robot';
  robot.innerHTML = '<span>🤖</span><p>Scanning…</p>';
  document.head.append(style);
  document.body.append(robot);

  // Browsers only allow sound after you have touched the page.
  let audio, busy = 0, beeps;
  addEventListener('pointerdown', () => {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  });
  function beep() {
    if (!audio) return;
    const tone = audio.createOscillator(), volume = audio.createGain();
    tone.frequency.value = 500 + Math.random() * 700;
    volume.gain.value = .08;
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + .12);
  }

  const send = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const scanning = options && typeof options.body === 'string' && options.body.includes('"image"');
    if (!scanning) return send(url, options);
    if (!busy++) { robot.style.display = 'flex'; beeps = setInterval(beep, 400); }
    try {
      return await send(url, options);
    } finally {
      if (!--busy) { robot.style.display = 'none'; clearInterval(beeps); }
    }
  };
})();
