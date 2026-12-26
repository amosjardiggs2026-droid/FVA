(function () {
  const report = document.getElementById('report');
  const answer = document.getElementById('answer');
  const question = report.querySelector('input:not([type=password])');
  const analyze = [...report.querySelectorAll('button')].find(b => b.textContent === 'Analyze this picture');
  const make = text => Object.assign(document.createElement('button'), { textContent: text });
  const talk = make('🎤 Ask by voice'), read = make('🔊 Read aloud'), quiet = make('⏹ Stop voice');
  answer.before(talk, read, quiet);

  let speakNext = false;
  function speak(text) {
    speechSynthesis.cancel();
    (text.match(/[^.!?\n]+[.!?]*/g) || []).forEach(part => {
      const voice = new SpeechSynthesisUtterance(part.replace(/[▶•]/g, ''));
      voice.lang = 'en-US';
      speechSynthesis.speak(voice);
    });
  }

  read.onclick = () => {
    const lines = [...report.querySelectorAll('div p')].map(p => p.textContent).join('\n');
    const single = answer.textContent.startsWith('Explanations') ? '' : answer.textContent;
    speak(single + '\n' + lines || 'There is no report yet.');
  };
  quiet.onclick = () => speechSynthesis.cancel();

  const Listen = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Listen) { talk.disabled = true; talk.textContent = '🎤 Voice not supported here'; return; }

  talk.onclick = () => {
    speechSynthesis.cancel();
    const ear = new Listen();
    ear.lang = 'en-US';
    talk.textContent = '🎤 Listening…';
    ear.onresult = e => {
      question.value = e.results[0][0].transcript;
      speakNext = true;
      analyze.click();
    };
    ear.onerror = e => { answer.textContent = 'Voice error: ' + e.error; };
    ear.onend = () => { talk.textContent = '🎤 Ask by voice'; };
    ear.start();
  };

  // Read the answer to a spoken question as soon as it arrives.
  new MutationObserver(() => {
    if (speakNext && !answer.textContent.startsWith('Analyzing')) {
      speakNext = false;
      speak(answer.textContent);
    }
  }).observe(answer, { childList: true });
})();
