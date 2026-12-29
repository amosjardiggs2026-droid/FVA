// Fixes the team colours in the 3D view.
(function () {
  let named = '', swapped = false;

  players = function (people, attacking) {
    named = attacking || '';
    swapped = false;
    return people.map(p => {
      const feet = [15, 16].filter(i => seen(p[i]));
      const ids = feet.length ? feet : [13, 14].filter(i => seen(p[i]));
      const x = ids.reduce((s, i) => s + p[i].x, 0) / ids.length;
      const y = Math.max(...ids.map(i => p[i].y)) + torso(p) * (feet.length ? .15 : .8);
      return { x, y, colour: shirt(p) };
    });
  };

  // The player nearest the goal is the keeper. The others are split into two teams.
  function sort() {
    const people = marks.filter(m => m.colour);
    const fromGoal = m => Math.hypot(...ground(m.x, m.y));
    const first = [...people].sort((a, b) => fromGoal(a) - fromGoal(b))[0];
    const keeper = first && fromGoal(first) < 10 ? first : null;
    if (keeper) keeper.team = '#ffb400';
    const rest = people.filter(m => m !== keeper);
    if (!rest.length) return;
    let centres = [rest[0].colour, rest[0].colour], far = 0;
    rest.forEach(a => rest.forEach(b => {
      if (gap(a.colour, b.colour) > far) { far = gap(a.colour, b.colour); centres = [a.colour, b.colour]; }
    }));
    const nearest = m => gap(m.colour, centres[0]) <= gap(m.colour, centres[1]) ? 0 : 1;
    for (let round = 0; round < 5; round++) {
      centres = centres.map((old, n) => {
        const mine = rest.filter(m => nearest(m) === n);
        return mine.length ? old.map((_, i) => mine.reduce((s, m) => s + m.colour[i], 0) / mine.length) : old;
      });
    }
    // Red attacks: the colour the AI named, or else the team nearest the ball.
    const ball = marks.find(m => m.team === 'ball');
    let red = rest.filter(m => nearest(m) === 0).length >= rest.length / 2 ? 0 : 1;
    if (named) red = gap(centres[0], rgb(named)) <= gap(centres[1], rgb(named)) ? 0 : 1;
    else if (ball) {
      const toBall = m => Math.hypot(m.x - ball.x, m.y - ball.y);
      red = nearest([...rest].sort((a, b) => toBall(a) - toBall(b))[0]);
    }
    if (swapped) red = 1 - red;
    rest.forEach(m => m.team = nearest(m) === red ? '#e31414' : '#1450ff');
  }

  const swap = document.createElement('button');
  swap.textContent = '🔁 Swap red and blue';
  swap.onclick = () => { swapped = !swapped; sort(); render(); };
  c.after(swap);

  const before = update;
  update = function () {
    before();
    if (!H) return;
    sort();
    render();
  };
})();
