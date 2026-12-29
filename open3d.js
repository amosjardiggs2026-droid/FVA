// Adds a "3D view" button to the main app.
(function () {
  const link = document.createElement('a');
  link.href = 'view3d.html';
  link.target = '_blank';
  link.textContent = '🏟️ 3D view';
  link.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:12px 18px;' +
    'background:#1450ff;color:#fff;border-radius:24px;font-weight:bold;text-decoration:none';
  document.body.appendChild(link);
})();
