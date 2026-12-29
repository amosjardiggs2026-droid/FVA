// "3D view" button: opens the 3D view inside the app, using the picture you are reviewing.
(function () {
  let latest = null, shown = '';

  // Remember the clean picture used by the offside check (photo or paused video).
  const heading = [...document.querySelectorAll('h2')].find(h => h.textContent === 'Offside check');
  if (heading) {
    const g = heading.parentElement.querySelector('canvas').getContext('2d');
    const draw = g.drawImage.bind(g);
    g.drawImage = (source, ...rest) => {
      if (source instanceof HTMLCanvasElement) latest = source;
      draw(source, ...rest);
    };
  }
  // Also remember a video when you pause it or move to another moment.
  ['pause', 'seeked'].forEach(type => document.addEventListener(type, e => {
    if (e.target.videoWidth) latest = e.target;
  }, true));

  const style = (el, css) => (el.style.cssText = css, el);
  const button = text => {
    const b = document.createElement('button');
    b.textContent = text;
    return b;
  };

  const open = style(button('🏟️ 3D view'), 'position:fixed;left:12px;bottom:12px;z-index:9998;padding:12px 18px;' +
    'background:#1450ff;color:#fff;border:0;border-radius:24px;font-weight:bold');
  const screen = style(document.createElement('div'), 'position:fixed;inset:0;z-index:9999;background:#fff;' +
    'display:none;flex-direction:column');
  const close = style(button('✖ Close 3D'), 'align-self:flex-end;margin:8px;padding:10px 16px;border-radius:20px');
  const frame = style(document.createElement('iframe'), 'flex:1;width:100%;border:0');
  screen.append(close, frame);
  document.body.append(open, screen);
  close.onclick = () => { screen.style.display = 'none'; };

  open.onclick = () => {
    const width = latest && (latest.videoWidth || latest.width);
    const height = latest && (latest.videoHeight || latest.height);
    if (!width) return alert('First choose a photo in Offside check, or pause a video.');
    const code = document.querySelector('#report input[type=password]').value;
    if (!code) return alert('Type your passcode in the app first.');

    const copy = document.createElement('canvas');
    copy.width = width;
    copy.height = height;
    copy.getContext('2d').drawImage(latest, 0, 0, width, height);
    const picture = copy.toDataURL('image/jpeg', .9);
    screen.style.display = 'flex';
    if (picture === shown) return; // Same picture: keep the 3D view, no new AI scan.
    shown = picture;

    frame.onload = () => {
      const win = frame.contentWindow, page = win.document;
      copy.toBlob(blob => {
        const data = new win.DataTransfer();
        data.items.add(new win.File([blob], 'review.jpg', { type: 'image/jpeg' }));
        page.querySelector('#code').value = code;
        page.querySelector('#code').hidden = true;
        const file = page.querySelector('#file');
        file.files = data.files;
        file.hidden = true;
        file.onchange();
      }, 'image/jpeg', .9);
    };
    frame.src = 'view3d.html?t=' + Date.now();
  };
})();
