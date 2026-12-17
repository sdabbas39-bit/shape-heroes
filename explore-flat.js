/* explore-flat.js : «اكتشفْ!» in the flat card modes too («العب بالبطاقات المسطّحة», ?flat=1, or no WebGL).
   - path-1 flat game (game.js): when a level that has a card starts, the card opens over the board first.
   - path-2 flat tour (tour360.js): when a station that has a card opens, its dialog waits hidden under the card;
     the station's question voice comes after the pupil presses «طبّقْ ما اكتشفتَه».
   Each card opens once per visit, as in the 3D modes. The 3D game (body.g3) and the 3D tour game (body.tg) open the
   cards themselves (game3d.js, tour-game.js), so this file stays out of them.
   Copied into site/ by tools/site_post.py; loaded after explore.js (and after game.js / tour360.js). */
(function () {
  "use strict";
  var U = window.UI, X = window.Explore, body = document.body;
  if (!U || !X) return;
  var done = { levels: {}, stations: {} };

  /* ---------- path 1: the flat drag game ---------- */
  var board = document.getElementById("board");
  if (board && window.GAME) {
    var seen = -1;
    new MutationObserver(function () {
      var k = window.GAME.lv;
      if (body.classList.contains("g3") || !board.childNodes.length || k === seen) return;
      seen = k;
      var cfg = !done.levels[k] && X.cfg("levels", k);
      if (!cfg) return;
      X.open(cfg).then(function () {
        done.levels[k] = 1;
        var t = document.querySelector("#board .tile"); if (t && t.focus) t.focus();
      });
    }).observe(board, { childList: true });
  }

  /* ---------- path 2: the flat tour ---------- */
  if (window.TOUR) {
    new MutationObserver(function (muts) {
      if (body.classList.contains("tg")) return;
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (ov) {
          if (!ov.classList || !ov.classList.contains("overlay") || !ov.querySelector("#st-q")) return;
          var k = window.TOUR.open, cfg = k >= 0 && !done.stations[k] && !window.TOUR.done[k] && X.cfg("stations", k);
          if (!cfg) return;
          ov.style.visibility = "hidden";
          if (U.stopVoice) U.stopVoice();
          X.open(cfg).then(function () {
            done.stations[k] = 1;
            ov.style.visibility = "";
            if (!ov.isConnected) return;
            var d = ov.querySelector(".dialog"); if (d) d.focus();
            var s = station(k); if (s && s.audio && s.audio.stem) U.say(s.audio.stem);
          });
        });
      });
    }).observe(body, { childList: true });
  }
  function station(k) {
    var n = parseInt(U.param("path"), 10), paths = (U.data && U.data.paths) || [];
    var P = paths.filter(function (p) { return p.n === n && p.activity && p.activity.stations; })[0]
         || paths.filter(function (p) { return p.activity && p.activity.stations; })[0];
    return P ? P.activity.stations[k] : null;
  }
})();
