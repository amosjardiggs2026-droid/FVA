// Lets you drag the ball to the right place on the picture.
(function () {
  let dragging = false;
  const find = () => marks.find(m => m.team === 'ball');
  const before = drawPhoto;
  drawPhoto = function () {
    before();
    if (!corners.length) return;
    if (!find()) marks.push({ x: photo.width / 2, y: photo.height * .7, team: 'ball' });
    const b = find();
    g.beginPath();
    g.arc(b.x, b.y, photo.width / 70, 0, 7);
    g.lineWidth = 5;
    g.strokeStyle = 'cyan';
    g.stroke();
    g.lineWidth = 2;
  };

  photo.addEventListener('pointerdown', e => {
    const b = find();
    if (!b) return;
    const [x, y] = at(e);
    if (Math.hypot(b.x - x, b.y - y) > photo.width / 25) return;
    dragging = true;
    photo.setPointerCapture(e.pointerId);
    e.stopImmediatePropagation();
  }, true);
  photo.addEventListener('pointermove', e => {
    if (!dragging) return;
    const [x, y] = at(e);
    Object.assign(find(), { x, y });
    drawPhoto();
  });
  const drop = () => {
    if (!dragging) return;
    dragging = false;
    update();
  };
  photo.addEventListener('pointerup', drop);
  photo.addEventListener('pointercancel', drop);
})();
