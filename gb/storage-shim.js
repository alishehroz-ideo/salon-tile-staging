// GameBull: keeps the client's localStorage keys to this game. A classic script loaded in app.html BEFORE their first script.
// Their code (app.js, audio.js, board-picker.js, effects.js) uses five keys that are Tile Master's own: tile-master-muted,
// tile-master-audio-version, tile-master-recent-boards, tile-master-scores, tile-master-effects (and reads tile-master-browser).
// Tile Master (TILE_MASTER: these keys as they are) and Kappa Sushi Tile (KAPPA_SUSHI_TILE: KappaSushiTile_client_*) are served
// from the same alishehroz-ideo.github.io origin, so without this a mute here would mute Tile Master and the recent-layout list
// would be shared. Every key starting "tile-master-" is stored as "SalonTile_client_<rest>" instead, by this page's own
// localStorage; their files stay byte-identical. The sound choice itself is SalonTile_Muted (client-hooks.js).
(function () {
  "use strict";
  var FROM = "tile-master-", TO = "SalonTile_client_";
  var map = function (k) { k = String(k); return k.indexOf(FROM) === 0 ? TO + k.slice(FROM.length) : k; };
  try {
    var P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
    P.getItem = function (k) { return get.call(this, this === window.localStorage ? map(k) : k); };
    P.setItem = function (k, v) { return set.call(this, this === window.localStorage ? map(k) : k, v); };
    P.removeItem = function (k) { return del.call(this, this === window.localStorage ? map(k) : k); };
  } catch (e) { /* no storage */ }
})();
