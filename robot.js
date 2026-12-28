(function () {
  const style = document.createElement('style');
  style.textContent =
    '#robot{position:fixed;inset:0;z-index:99;display:none;flex-direction:column;align-items:center;' +
    'justify-content:center;background:rgba(255,255,255,.82);color:#12306b;font-weight:700;pointer-events:none}' +
    '#robot svg{width:220px;animation:turn 2.4s ease-in-out infinite alternate}' +
    '#robot .eye{animation:glow 1s ease-in-out infinite alternate}' +
    '#robot .beam{animation:sweep 1.6s ease-in-out infinite alternate}' +
    '@keyframes turn{from{transform:perspective(500px) rotateY(-35deg)}to{transform:perspective(500px) rotateY(35deg)}}' +
    '@keyframes glow{from{opacity:.45}to{opacity:1}}' +
    '@keyframes sweep{from{transform:translateY(0)}to{transform:translateY(62px)}}' +
    '#report #answer,#report div p,p[style*="1.2rem"]{font-size:12pt!important;font-weight:700!important;color:#12306b}';

  const robot = document.createElement('div');
  robot.id = 'robot';
  robot.innerHTML =
    '<svg viewBox="0 0 200 210">' +
    '<rect x="78" y="172" width="44" height="26" rx="8" fill="#9aa8c4"/>' +
    '<ellipse cx="100" cy="95" rx="78" ry="86" fill="#eef2fa" stroke="#12306b" stroke-width="3"/>' +
    '<circle cx="21" cy="100" r="11" fill="#12306b"/><circle cx="179" cy="100" r="11" fill="#12306b"/>' +
    '<rect x="38" y="55" width="124" height="80" rx="38" fill="#0b1530"/>' +
    '<rect class="eye" x="62" y="82" width="26" height="12" rx="6" fill="#35e0ff"/>' +
    '<rect class="eye" x="112" y="82" width="26" height="12" rx="6" fill="#35e0ff"/>' +
    '<rect class="beam" x="50" y="62" width="100" height="3" rx="1.5" fill="#35e0ff" opacity=".8"/>' +
    '<path d="M82 152 h36" stroke="#12306b" stroke-width="4" stroke-linecap="round"/>' +
    '</svg><p></p>';
  document.head.append(style);
  document.body.append(robot);

  const words = robot.querySelector('p');
  let busy = 0, timer, lastSpoken = 0;

  function say(text) {
    words.textContent = text + '…';
    if (Date.now() - lastSpoken < 3500 || speechSynthesis.speaking) return;
    lastSpoken = Date.now();
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'en-US';
    voice.pitch = .6;
    voice.rate = .9;
    voice.volume = .7;
    speechSynthesis.speak(voice);
  }

  const send = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const body = options && typeof options.body === 'string' ? options.body : '';
    if (!body.includes('"image"')) return send(url, options);
    if (!busy++) {
      const pitch = body.includes('GOAL LINE') || body.includes('"mode":"football"');
      const lines = pitch ? ['Scanning the pitch', 'Checking the lines', 'Analyzing the players']
        : ['Scanning the picture', 'Analyzing the details'];
      let i = 0;
      robot.style.display = 'flex';
      say(lines[0]);
      timer = setInterval(() => say(lines[++i % lines.length]), 4000);
    }
    try {
      return await send(url, options);
    } finally {
      if (!--busy) { robot.style.display = 'none'; clearInterval(timer); }
    }
  };
})();
