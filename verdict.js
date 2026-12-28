(function () {
  const old = document.querySelector('p[style*="1.2rem"]');
  const say = [...document.querySelectorAll('button')].find(b => b.textContent === '🔊 Say result');
  const confirm = Object.assign(document.createElement('button'), { textContent: '✅ Confirm dots and decide' });
  const result = document.createElement('p');
  result.style.cssText = 'font-size:12pt;font-weight:700;color:#12306b';
  old.style.display = 'none';
  old.after(confirm, result);
  let timer;

  function speak(text) {
    speechSynthesis.cancel();
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'en-US';
    speechSynthesis.speak(voice);
  }

  // Moving any dot removes the earlier decision.
  new MutationObserver(() => {
    clearTimeout(timer);
    const robot = document.getElementById('robot');
    if (robot) robot.style.display = 'none';
    result.textContent = old.textContent ? 'Arrange the dots, then tap Confirm.' : '';
  }).observe(old, { childList: true });

  confirm.onclick = () => {
    if (!old.textContent) { result.textContent = 'Choose a picture first.'; return; }
    clearTimeout(timer);
    const robot = document.getElementById('robot');
    if (robot) {
      robot.querySelector('p').textContent = 'Checking your lines, please wait.';
      robot.style.display = 'flex';
    }
    result.textContent = 'Checking…';
    speak('Checking your lines, please wait.');
    timer = setTimeout(() => {
      if (robot) robot.style.display = 'none';
      result.textContent = 'Decision: ' + old.textContent.replace('If the dots are right: ', '');
      speak(result.textContent);
    }, 3500);
  };

  say.onclick = () => speak(result.textContent || 'No result yet.');
})();
