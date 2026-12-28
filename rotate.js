(function () {
  document.querySelectorAll('video, canvas').forEach(picture => {
    const bar = document.createElement('div');
    bar.innerHTML = '🔄 Turn <input type="range" min="0" max="360" value="0" style="width:60%;vertical-align:middle"> ' +
      '<button>Straight</button>';
    picture.after(bar);
    const slider = bar.querySelector('input'), reset = bar.querySelector('button');
    const video = picture.tagName === 'VIDEO';

    // Turn the picture and shrink it so it stays inside its space.
    function turn(degrees) {
      slider.value = degrees;
      const w = picture.offsetWidth, h = picture.offsetHeight;
      const c = Math.abs(Math.cos(degrees * Math.PI / 180)), s = Math.abs(Math.sin(degrees * Math.PI / 180));
      picture.style.rotate = degrees % 360 ? degrees + 'deg' : '';
      picture.style.scale = degrees % 360 && w && h ? Math.min(w / (w * c + h * s), h / (w * s + h * c)) : '';
    }

    // Show the slider only when there is a picture, and only let video turn when paused.
    function check() {
      bar.style.display = picture.offsetHeight > 40 ? '' : 'none';
      slider.disabled = reset.disabled = video && !picture.paused;
    }

    slider.oninput = () => turn(Number(slider.value));
    reset.onclick = () => turn(0);
    if (video) {
      picture.addEventListener('play', () => { turn(0); check(); });
      ['pause', 'loadeddata', 'emptied'].forEach(name => picture.addEventListener(name, check));
    } else {
      // Dots only drag correctly on a straight picture, so the first touch straightens it.
      window.addEventListener('pointerdown', e => {
        if (e.target === picture && Number(slider.value) % 360) { e.stopPropagation(); turn(0); }
      }, true);
    }
    new ResizeObserver(check).observe(picture);
    check();
  });
})();
