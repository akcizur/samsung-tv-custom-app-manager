(function () {
  'use strict';
  var status = document.getElementById('status');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('.app-tile'));
  var index = 0;
  function focusTile(next) { if (!tiles.length) return; index = (next + tiles.length) % tiles.length; tiles[index].focus(); }
  function activate(tile) {
    if (!tile) return;
    if (tile.dataset.action === 'hello') status.textContent = 'HELLO FROM TIZEN';
    else if (tile.dataset.action === 'about') status.textContent = 'CUSTOM WEB APP · 1.0.0';
  }
  tiles.forEach(function (tile) { tile.addEventListener('click', function () { activate(tile); }); });
  document.addEventListener('keydown', function (event) {
    var key = event.keyCode || event.which;
    if (key === 37 || key === 38) { event.preventDefault(); focusTile(index - 1); }
    else if (key === 39 || key === 40) { event.preventDefault(); focusTile(index + 1); }
    else if (key === 13) { event.preventDefault(); activate(tiles[index]); }
    else if (key === 10009 || key === 27 || key === 8) { status.textContent = 'BACK'; }
  }, false);
  if (tiles.length) focusTile(0);
})();
