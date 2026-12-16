/* tour-heroes.js : the shape heroes stand beside the stations of the 360 tour («مقرّ الأبطال»).
   Runs after tour360.js has built its A-Frame scene; the models load after the scene shows, so the tour starts as fast as before.
   A hero jumps when its station is answered (after the question window closes). Copied into site/ by tools/site_post.py (project-local). */
(function () {
  "use strict";
  var MAP = [["triangle"], ["square"], ["rectangle"], ["parallelogram"], ["circle"], ["hexagon", "trapezoid"]];
  var EYE = 1.6, H = 1.15, X = 1.05;
  var started = false;
  function reduced() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }

  function whenScene(cb) {
    var t = setInterval(function () {
      var sc = document.querySelector("a-scene");
      if (sc && sc.hasLoaded && document.querySelector("[station-badge]")) { clearInterval(t); cb(sc); }
    }, 400);
  }
  function add(sc) {
    if (started || !window.AFRAME) return;
    started = true;
    var T = AFRAME.THREE, Loader = T.GLTFLoader;
    if (!Loader) return;
    var loader = new Loader(), cache = {}, people = [];
    var roots = Array.prototype.map.call(document.querySelectorAll("[station-badge]"), function (b) { return b.parentNode; });
    function load(id) {
      if (!cache[id]) cache[id] = new Promise(function (res) {
        loader.load("models/" + id + ".glb", function (g) { res(g.scene); }, undefined, function () { res(null); });
      });
      return cache[id];
    }
    roots.forEach(function (root, k) {
      var ids = MAP[k] || [];
      ids.forEach(function (id, j) {
        load(id).then(function (src) {
          if (!src) return;
          var obj = src.clone(true);
          obj.updateMatrixWorld(true);
          var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3()), s = H / (sz.y || 1);
          obj.scale.setScalar(s);
          obj.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
          var hold = new T.Group(), jump = new T.Group();
          hold.add(jump); jump.add(obj);
          hold.position.set(j ? -X : X, -EYE, 0.15);
          hold.scale.setScalar(0.001);
          root.object3D.add(hold);
          people.push({ k: k, j: j, jump: jump, hold: hold, t0: performance.now(), done: false });
        });
      });
    });
    var calm = reduced();
    (function frame(now) {
      var st = window.TOUR && window.TOUR.done;
      people.forEach(function (p) {
        var age = (now - p.t0) / 600;
        var g = Math.min(1, age), e = 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
        p.hold.scale.setScalar(Math.max(0.001, calm ? 1 : e));
        if (!calm) p.jump.rotation.y = Math.sin(now / 1500 + p.k + p.j) * 0.25;
        // jump once the station is answered and its question window is closed (so the pupil sees it)
        if (st && st[p.k] && !p.done && window.TOUR.open < 0) { p.done = true; p.jumpAt = now + p.j * 180; }
        if (p.jumpAt && now >= p.jumpAt) {
          var q = Math.min(1, (now - p.jumpAt) / 900);
          p.jump.position.y = Math.sin(Math.PI * q) * 0.5;
          if (!calm) p.jump.rotation.y = q * Math.PI * 2;
          if (q >= 1) { p.jumpAt = 0; p.jump.position.y = 0; }
        }
      });
      requestAnimationFrame(frame);
    })(performance.now());
  }
  whenScene(add);
})();
