(function () {
  const style = document.createElement('style');
  style.textContent =
    '#robot{position:fixed;inset:0;z-index:99;display:none;flex-direction:column;align-items:center;' +
    'justify-content:center;background:rgba(255,255,255,.85);color:#12306b;font-weight:700;pointer-events:none}' +
    '#robot svg{width:230px;animation:float 3s ease-in-out infinite alternate}' +
    '#robot .face{animation:glance 2.6s ease-in-out infinite alternate}' +
    '#robot .ring{animation:spin 6s linear infinite}' +
    '@keyframes float{from{transform:translateY(6px) rotate(-5deg)}to{transform:translateY(-6px) rotate(5deg)}}' +
    '@keyframes glance{from{transform:translateX(-14px)}to{transform:translateX(14px)}}' +
    '@keyframes spin{to{stroke-dashoffset:-600}}' +
    '#report #answer,#report div p,p[style*="1.2rem"]{font-size:12pt!important;font-weight:700!important;color:#12306b}';

  const robot = document.createElement('div');
  robot.id = 'robot';
  robot.innerHTML =
    '<svg viewBox="0 0 220 220">' +
    '<defs><radialGradient id="shell" cx="35%" cy="28%" r="80%">' +
    '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c6e2"/></radialGradient></defs>' +
    '<circle class="ring" cx="110" cy="110" r="102" fill="none" stroke="#35b8ff" stroke-width="4" ' +
    'stroke-linecap="round" stroke-dasharray="90 60"/>' +
    '<circle cx="110" cy="110" r="84" fill="url(#shell)"/>' +
    '<g class="face">' +
    '<ellipse cx="110" cy="118" rx="56" ry="48" fill="#17377a"/>' +
    '<circle cx="90" cy="114" r="10" fill="#7fe9ff"/><circle cx="130" cy="114" r="10" fill="#7fe9ff"/>' +
    '<path d="M94 138 q16 10 32 0" fill="none" stroke="#7fe9ff" stroke-width="4" stroke-linecap="round"/>' +
    '</g></svg><p></p>';
  document.head.append(style);
  document.body.append(robot);

  const words = robot.querySelector('p');
  let busy = 0, lastSpoken = 0;

  const send = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const body = options && typeof options.body === 'string' ? options.body : '';
    if (!body.includes('"image"')) return send(url, options);
    if (!busy++) {
      const text = body.includes('GOAL LINE') ? 'Scanning the pitch, please wait.' : 'Scanning image, please wait.';
      words.textContent = text;
      robot.style.display = 'flex';
      // Speak once, not again for every picture of a whole video.
      if (Date.now() - lastSpoken > 30000) {
        lastSpoken = Date.now();
        speechSynthesis.cancel();
        const voice = new SpeechSynthesisUtterance(text);
        voice.lang = 'en-US';
        speechSynthesis.speak(voice);
      }
    }
    try {
      return await send(url, options);
    } finally {
      if (!--busy) robot.style.display = 'none';
    }
  };
})();
