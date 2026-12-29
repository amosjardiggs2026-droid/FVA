// Looks harder for small players, and paints each figure in its real jersey colour.
(function () {
  findPeople = async function (detector, picture) {
    const W = picture.width, H = picture.height, all = [];
    const areas = [[0, 0, 1, 1]];
    [0, .2, .4, .6].forEach(ax => [0, .275, .55].forEach(ay => areas.push([ax, ay, .4, .45])));
    for (const [ax, ay, aw, ah] of areas) {
      const zoom = aw < 1 ? 2 : 1;
      const piece = document.createElement('canvas');
      piece.width = Math.round(aw * W * zoom);
      piece.height = Math.round(ah * H * zoom);
      piece.getContext('2d').drawImage(picture, ax * W, ay * H, aw * W, ah * H, 0, 0, piece.width, piece.height);
      for (const pose of await detector.estimatePoses(piece)) {
        const p = pose.keypoints.map(k => ({ x: k.x / zoom + ax * W, y: k.y / zoom + ay * H, score: k.score }));
        if (human(p)) all.push({ p, score: p.reduce((s, k) => s + k.score, 0) });
      }
    }
    all.sort((a, b) => b.score - a.score);
    const kept = [];
    for (const a of all) {
      const ca = middle(a.p, [5, 6, 11, 12]);
      const same = kept.some(b => {
        const cb = middle(b.p, [5, 6, 11, 12]);
        return Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) < Math.max(torso(a.p), torso(b.p)) * .6;
      });
      if (!same) kept.push(a);
    }
    return kept.map(k => k.p);
  };

  // Make a measured shirt colour bright enough to see.
  function paint([r, g, b]) {
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
    const light = (max + min) / 2, range = max - min;
    const strong = range ? range / (1 - Math.abs(2 * light - 1)) : 0;
    if (light < .2 || (strong < .2 && light < .4)) return '#111111';
    if (light > .75 || (strong < .2 && light >= .4)) return '#ffffff';
    const R = r / 255, G = g / 255, B = b / 255;
    let hue = max === R ? (G - B) / range : max === G ? (B - R) / range + 2 : (R - G) / range + 4;
    hue = (hue * 60 + 360) % 360;
    return 'hsl(' + Math.round(hue) + ',' + Math.round(Math.max(strong, .75) * 100) + '%,' +
      Math.round(Math.min(.7, Math.max(.4, light)) * 100) + '%)';
  }

  const before = update;
  update = function () {
    before();
    if (!H) return;
    const groups = {};
    marks.filter(m => m.colour).forEach(m => (groups[m.team] = groups[m.team] || []).push(m));
    Object.values(groups).forEach(group => {
      const average = [0, 1, 2].map(i => group.reduce((s, m) => s + m.colour[i], 0) / group.length);
      const colour = paint(average);
      group.forEach(m => m.team = colour);
    });
    render();
    // The figures now wear real colours, so the swap button is not needed.
    [...document.querySelectorAll('button')].filter(x => x.textContent.includes('Swap')).forEach(x => x.hidden = true);
    setTimeout(() => {
      const say = document.querySelector('#say');
      if (say.textContent.includes('Red attacks')) say.textContent = '3D view updated.';
    });
  };
})();
