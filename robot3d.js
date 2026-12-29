// Keeps the robot on the 3D screen for the whole scan.
(function () {
  const say = document.querySelector('#say'), robot = document.querySelector('#robot');
  if (!robot) return;
  new MutationObserver(() => {
    const scanning = say.textContent.startsWith('Please wait');
    if (scanning) robot.querySelector('p').textContent = 'Scanning image, please wait.';
    robot.style.display = scanning ? 'flex' : 'none';
  }).observe(say, { childList: true, characterData: true, subtree: true });
})();
