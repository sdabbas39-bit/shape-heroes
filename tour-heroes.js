/* tour-heroes.js : turns the 360 tour into the heroes' HQ («مقرّ الأبطال») around the viewer.
   Runs after tour360.js has built its A-Frame scene (the tour starts as fast as before; this layer loads after it shows):
   - the daylight sky stays; the hills and cone trees go, and a bright plaza takes their place: a white floor with a honey
     rim, coloured tiles, a house for each hero made only of flat plane shapes, bunting of triangles, floating shapes,
     and the main HQ tower straight ahead with its name;
   - the heroes stand beside the stations and move (GLB clips idle / wave / jump); a hero jumps with a burst of stars
     when its station is answered (after the question window closes, so the pupil sees it);
   - the cloud of forgetting hovers over the plaza, shrinks with every answered station and flees when all are done,
     then every hero jumps and confetti falls;
   - the story (story.js, chapter 2): Captain Circle tells how the cloud put out the colours of the HQ; while the cloud
     speaks the whole HQ turns grey, area by area; every station answered brings the colours of its area back;
     when all are done the cloud flees and Captain Circle closes the chapter;
   - a secret mission (U8 + U9): 8 shining tiles float around the plaza, 4 squares (some tilted) and 4 rectangles. The pupil
     looks around and taps the squares only; a rectangle shakes and says why. A chip counts ٠/٤; all four found = stars,
     confetti and دِرْع jumps. It is a bonus: the stations and the finish do not depend on it.
   In the classroom (tour-school.js) the room is a 360° picture and the heroes fly out of the teacher's book.
   Plane shapes only (no solids). Copied into site/ by tools/site_post.py (project-local). */
(function () {
  "use strict";
  var MAP = [["triangle"], ["square"], ["rectangle"], ["parallelogram"], ["circle"], ["hexagon", "trapezoid"]];
  var COLORS = { circle: "#F87171", triangle: "#34D399", square: "#A78BFA", rectangle: "#FB923C", parallelogram: "#22D3EE", hexagon: "#FACC15", trapezoid: "#F472B6" };
  var HC = ["#F87171", "#34D399", "#A78BFA", "#FB923C", "#22D3EE", "#FACC15", "#F472B6"];
  var EYE = 1.6, H = 1.15, X = 1.05, RADIUS = 5;
  var started = false;
  function reduced() { return window.FILM ? FILM.reduced() : window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  // the film kit (film.js): sounds, easing, arcs. Without it the heroes still work, silently and on plain curves.
  var FX = window.FILM || {
    ease: { outCubic: function (p) { return 1 - Math.pow(1 - p, 3); }, inCubic: function (p) { return p * p * p; }, inOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; } },
    arc: function (a, b, h, p) { return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p + h * 4 * p * (1 - p), z: a.z + (b.z - a.z) * p }; }
  };
  function sfx(name, a, b) { var s = window.FILM && FILM.sfx; if (s && s[name]) s[name](a, b); }
  // a landing: squash (y ×0.85, x ×1.1), then one overshoot and settle — x/y only, the heroes are flat plates
  function land(q) { var a = Math.pow(1 - q, 2) * Math.cos(q * Math.PI * 3); return { x: 1 + 0.1 * a, y: 1 - 0.15 * a }; }
  // a question is on screen: the world holds still (DIRECTION.md: nothing moves while the pupil reads or answers)
  function asking() { var T0 = window.TOUR; return !!T0 && T0.open >= 0 && !T0.done[T0.open]; }

  function whenScene(cb) {
    var t = setInterval(function () {
      var sc = document.querySelector("a-scene");
      if (sc && sc.hasLoaded && document.querySelector("[station-badge]")) { clearInterval(t); cb(sc); }
    }, 400);
  }

  function add(sc) {
    if (started || !window.AFRAME) return;
    started = true;
    var T = AFRAME.THREE, U = window.UI || {}, C = U.C || { bg: "#F2F7FF", accent: "#1D4ED8", accent2: "#F59E0B", surface: "#FFFFFF", ink: "#0F172A" };
    var mix = (U.color && U.color.mix) || function (a) { return a; };
    var calm = reduced();
    var Loader = T.GLTFLoader;
    var roots = Array.prototype.map.call(document.querySelectorAll("[station-badge]"), function (b) { return b.parentNode; });
    var total = roots.length || 6;
    function ang(k) { return -k * (2 * Math.PI / total); }
    function at(a, r, y) { return new T.Vector3(r * Math.sin(a), y, -r * Math.cos(a)); }
    function flat(o) { var m = new T.MeshBasicMaterial(o); m.toneMapped = false; return m; }
    function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
    function tex(cv) { var t = new T.CanvasTexture(cv); if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
    var world = new T.Group(); sc.object3D.add(world);
    // path 2 in the classroom (tour-school.js): the room is a 360° picture; no plaza, houses or tower
    var school = window.SCHOOL360 && window.SCHOOL360.on && window.SCHOOL360.build ? window.SCHOOL360.build(sc, T, total) : null;
    var floaters = [], t0add = performance.now();
    function faceIn(o, a) { o.rotation.y = -a; }   // a plane at angle a looks back to the centre
    if (!school) {

    /* ---- the ground: no hills, no cone trees, light colours ---- */
    var env = sc.querySelector("[environment]");
    if (env) env.setAttribute("environment", {
      ground: "flat", groundTexture: "none", dressing: "none", fog: 0.05, grid: "none",
      groundColor: mix(C.bg, C.accent, 0.12), groundColor2: mix(C.bg, C.accent, 0.12)
    });

    /* ---- the plaza ---- */
    var pc = canvas(1024, 1024), pg = pc.getContext("2d");
    pg.fillStyle = C.surface; pg.beginPath(); pg.arc(512, 512, 512, 0, 7); pg.fill();
    pg.lineWidth = 30; pg.strokeStyle = C.accent2; pg.beginPath(); pg.arc(512, 512, 496, 0, 7); pg.stroke();
    pg.lineWidth = 9; pg.strokeStyle = mix(C.surface, C.accent, 0.3); pg.setLineDash([30, 22]);
    pg.beginPath(); pg.arc(512, 512, 430, 0, 7); pg.stroke(); pg.beginPath(); pg.arc(512, 512, 220, 0, 7); pg.stroke(); pg.setLineDash([]);
    // the centre: seven coloured slices, one for each hero
    for (var i = 0; i < 7; i++) {
      pg.fillStyle = mix(HC[i], "#ffffff", 0.35); pg.beginPath(); pg.moveTo(512, 512);
      pg.arc(512, 512, 120, i * 2 * Math.PI / 7, (i + 1) * 2 * Math.PI / 7); pg.closePath(); pg.fill();
    }
    pg.fillStyle = C.surface; pg.beginPath(); pg.arc(512, 512, 52, 0, 7); pg.fill();
    var plaza = new T.Mesh(new T.CircleGeometry(7.4, 96), flat({ map: tex(pc) }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.01; world.add(plaza);
    // coloured tiles around the plaza (plane shapes lying on the floor)
    var tileGeo = [new T.CircleGeometry(0.5, 32), new T.CircleGeometry(0.55, 3), new T.PlaneGeometry(0.8, 0.8), new T.CircleGeometry(0.5, 6), new T.PlaneGeometry(1.1, 0.6)];
    for (var t = 0; t < 28; t++) {
      var a = t * 2 * Math.PI / 28, tile = new T.Mesh(tileGeo[t % 5], flat({ color: mix(HC[t % 7], "#ffffff", 0.3) }));
      tile.rotation.x = -Math.PI / 2; tile.rotation.z = -a; tile.position.copy(at(a, 8.3, 0.012)); world.add(tile);
    }

    /* ---- the heroes' houses: flat plane shapes facing the middle ---- */
    function windowTex(kind) {
      var c = canvas(128, 128), g = c.getContext("2d");
      g.fillStyle = "#ffffff"; g.beginPath();
      if (kind === 0) g.arc(64, 64, 56, 0, 7); else g.rect(10, 10, 108, 108);
      g.fill(); g.strokeStyle = "#BFDBFE"; g.lineWidth = 10; g.stroke();
      g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 118); g.moveTo(10, 64); g.lineTo(118, 64); g.stroke();
      return tex(c);
    }
    var winTex = [windowTex(0), windowTex(1)];
    var heroIds = ["circle", "triangle", "square", "rectangle", "parallelogram", "hexagon", "trapezoid"];
    function house(a, r, id, tall) {
      var g = new T.Group(), color = COLORS[id], w = 3.0, h = tall ? 4.6 : 3.6;
      g.position.copy(at(a, r, 0)); faceIn(g, a);
      var body = new T.Mesh(new T.PlaneGeometry(w, h), flat({ color: mix(color, "#ffffff", 0.25), side: T.DoubleSide }));
      body.position.y = h / 2; g.add(body);
      var trim = new T.Mesh(new T.PlaneGeometry(w + 0.3, 0.28), flat({ color: color, side: T.DoubleSide }));
      trim.position.set(0, h, 0.01); g.add(trim);
      var door = new T.Mesh(new T.PlaneGeometry(0.85, 1.4), flat({ color: mix(color, "#000000", 0.25), side: T.DoubleSide }));
      door.position.set(0, 0.7, 0.02); g.add(door);
      var knob = new T.Mesh(new T.CircleGeometry(0.06, 16), flat({ color: C.accent2 })); knob.position.set(0.28, 0.7, 0.03); g.add(knob);
      [[-0.85, h - 1.0], [0.85, h - 1.0], [-0.85, h - 2.1], [0.85, h - 2.1]].forEach(function (p, j) {
        if (!tall && j > 1) return;
        var win = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), flat({ map: winTex[(heroIds.indexOf(id) + j) % 2], alphaTest: 0.5, side: T.DoubleSide }));
        win.position.set(p[0], p[1], 0.02); g.add(win);
      });
      // the roof sign: the hero's own shape, big, in its colour
      var sg;
      if (id === "circle") sg = new T.CircleGeometry(0.95, 48);
      else if (id === "triangle") sg = new T.CircleGeometry(1.15, 3);
      else if (id === "square") sg = new T.PlaneGeometry(1.6, 1.6);
      else if (id === "rectangle") sg = new T.PlaneGeometry(2.4, 1.2);
      else if (id === "hexagon") sg = new T.CircleGeometry(1.0, 6);
      else {
        var s = new T.Shape();
        if (id === "parallelogram") { s.moveTo(-1.2, -0.6); s.lineTo(0.6, -0.6); s.lineTo(1.2, 0.6); s.lineTo(-0.6, 0.6); }
        else { s.moveTo(-1.2, -0.6); s.lineTo(1.2, -0.6); s.lineTo(0.65, 0.6); s.lineTo(-0.65, 0.6); }
        s.closePath(); sg = new T.ShapeGeometry(s);
      }
      var sign = new T.Mesh(sg, flat({ color: color, side: T.DoubleSide }));
      sign.position.set(0, h + 1.15, 0.03);
      if (id === "triangle") sign.rotation.z = Math.PI / 2;
      if (id === "hexagon") sign.rotation.z = Math.PI / 2;
      g.add(sign);
      g.userData.top = h + 0.2;
      world.add(g);
      return g;
    }
    var houses = [];
    for (var k = 0; k < total; k++) houses.push({ a: ang(k + 0.5), g: house(ang(k + 0.5), 11, heroIds[(k + 1) % 7], k % 2 === 0) });
    // the HQ tower straight ahead, behind the first station, with its name
    (function tower() {
      var a = ang(0), g = new T.Group(); g.position.copy(at(a, 16, 0)); faceIn(g, a);
      var body = new T.Mesh(new T.PlaneGeometry(5.2, 7.2), flat({ color: mix(C.accent, "#ffffff", 0.78), side: T.DoubleSide }));
      body.position.y = 3.6; g.add(body);
      for (var c = 0; c < 3; c++) for (var r = 0; r < 2; r++) {
        var w = new T.Mesh(new T.PlaneGeometry(0.8, 0.8), flat({ map: winTex[(c + r) % 2], alphaTest: 0.5, side: T.DoubleSide }));
        w.position.set(-1.5 + c * 1.5, 1.3 + r * 1.4, 0.02); g.add(w);
      }
      var hex = new T.Mesh(new T.CircleGeometry(1.9, 6), flat({ color: C.accent, side: T.DoubleSide }));
      hex.rotation.z = Math.PI / 2; hex.position.set(0, 8.4, 0.02); g.add(hex);
      var nc = canvas(1024, 256), ng = nc.getContext("2d");
      ng.fillStyle = "#ffffff"; ng.beginPath(); ng.roundRect ? ng.roundRect(8, 8, 1008, 240, 120) : ng.rect(8, 8, 1008, 240); ng.fill();
      ng.lineWidth = 14; ng.strokeStyle = C.accent2; ng.stroke();
      ng.fillStyle = C.accent; ng.textAlign = "center"; ng.textBaseline = "middle"; ng.direction = "rtl";
      ng.font = '700 120px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'; ng.fillText("مقرّ الأبطال", 512, 136);
      var name = new T.Mesh(new T.PlaneGeometry(5.6, 1.4), flat({ map: tex(nc), alphaTest: 0.5, side: T.DoubleSide }));
      name.position.set(0, 5.6, 0.06); g.add(name);
      world.add(g);
    })();
    // bunting: little triangles hanging between the houses
    var flagGeo = new T.CircleGeometry(0.26, 3);
    houses.forEach(function (hs, k) {
      var nx = houses[(k + 1) % houses.length], p0 = at(hs.a, 11, hs.g.userData.top), p1 = at(nx.a, 11, nx.g.userData.top);
      for (var f = 1; f < 12; f++) {
        var u = f / 12, p = p0.clone().lerp(p1, u); p.y -= Math.sin(Math.PI * u) * 1.1;
        var fl = new T.Mesh(flagGeo, flat({ color: HC[(f + k) % 7], side: T.DoubleSide }));
        fl.position.copy(p); fl.rotation.y = -Math.atan2(p1.x - p0.x, -(p1.z - p0.z)) + Math.PI / 2; fl.rotation.z = -Math.PI / 2;
        world.add(fl);
      }
    });
    // flat shapes floating high up
    var floaters = [];
    var flGeo = [new T.CircleGeometry(0.5, 40), new T.CircleGeometry(0.6, 3), new T.PlaneGeometry(0.85, 0.85), new T.CircleGeometry(0.5, 6), new T.PlaneGeometry(1.2, 0.6)];
    for (var q = 0; q < 16; q++) {
      var fa = q * 2 * Math.PI / 16 + 0.2, fm = new T.Mesh(flGeo[q % 5], flat({ color: mix(HC[q % 7], "#ffffff", 0.15), side: T.DoubleSide }));
      var fy = 5.2 + (q % 3) * 0.9;
      fm.position.copy(at(fa, 8 + (q % 4), fy)); faceIn(fm, fa);
      fm.userData = { y: fy, k: q, spin: (q % 2 ? 1 : -1) * 0.25 };
      world.add(fm); floaters.push(fm);
    }
    }   // end of the HQ plaza (not in the classroom)

    /* ---- heroes with their clips, and the cloud ---- */
    var mixers = [], people = [], cloud = null, cloudGone = false, allDone = false, starTex = null;
    (function () {
      var c = canvas(64, 64), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.beginPath();
      for (var i = 0; i < 10; i++) { var r = i % 2 ? 12 : 30, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); }
      g.closePath(); g.fill(); starTex = tex(c);
    })();
    var bursts = [];
    function burst(pos, color, count, power) {
      if (calm) return;
      var mat = new T.SpriteMaterial({ map: starTex, color: new T.Color(color), transparent: true, depthWrite: false });
      var bits = [];
      for (var i = 0; i < count; i++) {
        var sp = new T.Sprite(mat), a = Math.random() * Math.PI * 2;
        sp.position.copy(pos); sp.scale.setScalar(0.14 + Math.random() * 0.12);
        sp.userData.v = new T.Vector3(Math.cos(a) * power, (0.6 + Math.random()) * power, Math.sin(a) * power);
        sc.object3D.add(sp); bits.push(sp);
      }
      bursts.push({ t0: performance.now(), bits: bits, pos: pos.clone(), mat: mat });
    }
    function rig(obj, clips, first) {
      if (!clips || !clips.length || !T.AnimationMixer) return null;
      var m = new T.AnimationMixer(obj), a = { m: m, act: {}, cur: null };
      clips.forEach(function (c) { a.act[c.name] = m.clipAction(c); });
      if (a.act.jump) { a.act.jump.setLoop(T.LoopOnce, 1); }
      m.addEventListener("finished", function () { play(a, "idle"); });
      var f = a.act[first || "idle"]; if (f) { f.play(); f.time = Math.random() * 2; a.cur = first || "idle"; }
      mixers.push(a);
      return a;
    }
    function play(a, name) {
      if (!a || !a.act[name] || calm) return false;
      var next = a.act[name], prev = a.cur ? a.act[a.cur] : null;
      if (prev === next && name === "idle") return true;
      next.reset(); next.play();
      if (prev && prev !== next) prev.crossFadeTo(next, 0.18, false);
      a.cur = name; return true;
    }
    var cache = {};
    function load(id) {
      if (!Loader) return Promise.resolve(null);
      if (!cache[id]) cache[id] = new Promise(function (res) {
        new Loader().load("models/" + id + ".glb", function (g) { res(g); }, undefined, function () { res(null); });
      });
      return cache[id];
    }
    function sized(g, height) {
      var obj = g.scene.clone(true);
      obj.updateMatrixWorld(true);
      var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3()), s = height / (sz.y || 1);
      obj.scale.setScalar(s);
      obj.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
      return obj;
    }
    roots.forEach(function (root, k) {
      (MAP[k] || []).forEach(function (id, j) {
        load(id).then(function (g) {
          if (!g) return;
          var obj = sized(g, H), hold = new T.Group(), jump = new T.Group();
          hold.add(jump); jump.add(obj);
          hold.position.set(j ? -X : X, -EYE, 0.15);
          hold.scale.setScalar(0.001);
          root.object3D.add(hold);
          var pp = { k: k, j: j, id: id, jump: jump, hold: hold, anim: rig(obj, g.animations), t0: performance.now(), done: false };
          if (school) {
            hold.add(school.shadow());
            // the heroes jump out of the teacher's open book and fly to their places (while the story starts)
            var bk = school.book();
            if (bk && !calm) {
              root.object3D.updateMatrixWorld(true);
              pp.fly = { from: root.object3D.worldToLocal(bk.clone()), to: hold.position.clone(), w: bk };
              pp.t0 = Math.max(performance.now(), t0add + 1700) + people.length * 230;
            }
          }
          people.push(pp);
        });
      });
    });
    load("cloud").then(function (g) {
      if (!g) return;
      var obj = sized(g, 1.4);
      cloud = new T.Group(); cloud.add(obj);
      var cy = school ? 2.95 : 3.1, cs = school ? 0.75 : 1.25;
      cloud.position.copy(at(ang(0) + (school ? 0.55 : 0.8), school ? 5.6 : 7, cy));
      cloud.lookAt(0, cy, 0);
      cloud.userData = { y: cy, s: cs, s0: cs, a: rig(obj, g.animations, "float") };
      cloud.scale.setScalar(cs);
      sc.object3D.add(cloud);
    });

    /* ---- secret mission: find the 4 shining squares among shining rectangles (U8 square vs rectangle, U9 tilted) ---- */
    var hunt = (function () {
      var css = document.createElement("style");
      css.textContent = ".t-hunt{position:fixed;z-index:10;top:calc(140px + env(safe-area-inset-top));inset-inline-start:14px;max-width:calc(100% - 132px);" +
        "display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:16px;background:var(--surface,#fff);color:var(--ink,#0F172A);" +
        "border:3px solid var(--accent2,#F59E0B);box-shadow:0 6px 16px rgba(15,23,42,.16);font:700 15px/1.35 var(--head,sans-serif)}" +
        ".t-hunt svg{flex:none;width:22px;height:22px}.t-hunt b{flex:none;padding:1px 9px;border-radius:999px;background:var(--accent2,#F59E0B);color:#1F1300}" +
        ".t-hunt.bad{border-color:#94A3B8;background:#F1F5F9}.t-hunt.good{border-color:#FFC21A}.t-hunt.won{border-color:#FFC21A;background:#FFF4CC}" +
        ".t-hunt.pop{animation:t-pop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes t-pop{40%{transform:scale(1.06)}}" +
        "@media (prefers-reduced-motion:reduce){.t-hunt.pop{animation:none}}";
      document.head.appendChild(css);
      var NEED = 4, found = 0, items = [], chip = null, msgTimer = null, finished = false;
      var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" fill="#A78BFA" stroke="#334155" stroke-width="2"/></svg>';
      // [angle in degrees from straight ahead (left = negative), height, size, square?, tilt, width:height]
      var SPOTS = [[-30, 1.25, 0.5, true, 0, 1], [-90, 2.15, 0.62, false, 0, 1.8], [-150, 1.0, 0.42, true, 45, 1], [-210, 1.9, 0.55, false, 90, 1.6],
        [-270, 1.15, 0.58, true, 20, 1], [-330, 2.25, 0.5, false, 30, 2.1], [-12, 2.6, 0.36, false, 70, 1.5], [-190, 0.75, 0.6, true, 0, 1]];
      var glow = (function () {
        var c = canvas(128, 128), g = c.getContext("2d"), rg = g.createRadialGradient(64, 64, 8, 64, 64, 64);
        rg.addColorStop(0, "rgba(255,240,180,.95)"); rg.addColorStop(0.55, "rgba(255,214,102,.45)"); rg.addColorStop(1, "rgba(255,214,102,0)");
        g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return tex(c);
      })();
      SPOTS.forEach(function (sp, i) {
        var a = sp[0] * Math.PI / 180, size = sp[2], sq = sp[3], w = sq ? size : size * Math.sqrt(sp[5]), h = sq ? size : size / Math.sqrt(sp[5]);
        var g = new T.Group(); g.position.copy(at(a, 3.7 + (i % 3) * 0.5, sp[1])); faceIn(g, a);
        var spin = new T.Group(); g.add(spin);
        var halo = new T.Mesh(new T.PlaneGeometry(1, 1), flat({ map: glow, transparent: true, depthWrite: false }));
        halo.scale.setScalar(Math.max(w, h) * 2.3); halo.position.z = -0.02; spin.add(halo);
        var tilt = new T.Group(); tilt.rotation.z = sp[4] * Math.PI / 180; spin.add(tilt);
        var rim = new T.Mesh(new T.PlaneGeometry(w + 0.08, h + 0.08), flat({ color: "#ffffff" })); rim.position.z = -0.005; tilt.add(rim);
        var face = new T.Mesh(new T.PlaneGeometry(w, h), flat({ color: HC[(i * 3 + 1) % 7] })); tilt.add(face);
        world.add(g);
        var it = { g: g, spin: spin, halo: halo, face: face, c0: face.material.color.clone(), sq: sq, tilted: sp[4] % 90 !== 0, small: size < 0.45, got: false, k: i, pick: [face, rim, halo], shakeAt: 0 };
        [face, rim, halo].forEach(function (m) { m.userData.hunt = it; });
        items.push(it);
      });
      function say(html, cls, ms) {
        if (!chip) return;
        chip.className = "t-hunt" + (cls ? " " + cls : ""); void chip.offsetWidth; chip.classList.add("pop");
        chip.querySelector("span").textContent = html;
        clearTimeout(msgTimer);
        if (ms) msgTimer = setTimeout(base, ms);
      }
      function base() {
        if (!chip || finished) return;
        chip.className = "t-hunt";
        chip.querySelector("span").textContent = "مهمة سرّية: جِد المربعات اللامعة";
      }
      function showChip() {
        chip = document.createElement("div"); chip.className = "t-hunt"; chip.setAttribute("role", "status");
        chip.innerHTML = ICON + "<span></span><b></b>";
        document.body.appendChild(chip); count(); base();
      }
      function count() { if (chip) chip.querySelector("b").textContent = (U.ar ? U.ar(found) : found) + "/" + (U.ar ? U.ar(NEED) : NEED); }
      function tap(it) {
        if (it.got || finished) return;
        if (!it.sq) {
          it.shakeAt = performance.now(); if (U.sfx) U.sfx.wrong();
          say("هذا مستطيل ممدود، وليس مربعًا. ابحث عن مربع.", "bad", 2600);
          return;
        }
        it.got = true; found += 1; count(); if (U.sfx) U.sfx.right();
        it.g.updateMatrixWorld(true);
        burst(it.g.getWorldPosition(new T.Vector3()), "#FACC15", 14, 1);
        it.goneAt = performance.now();
        if (found >= NEED) {
          finished = true;
          say("وجدتَ المربعات الأربعة! 🎉", "won");
          if (U.confetti) U.confetti(2400); if (U.sfx) setTimeout(U.sfx.win, 300);
          items.forEach(function (x) { if (!x.got) x.goneAt = performance.now() + 400; });
          people.forEach(function (pp) { if (pp.id === "square") { play(pp.anim, "jump"); pp.jump.updateMatrixWorld(true); burst(pp.jump.localToWorld(new T.Vector3(0, H * 0.9, 0)), COLORS.square, 16, 1.2); } });
        } else say(it.tilted ? "نعم! هذا مربع وإن كان مائلًا." : it.small ? "نعم! هذا مربع وإن كان صغيرًا." : "نعم! هذا مربع.", "good", 2200);
      }
      // taps on the canvas (a tap, not a drag): the tiles are plain three.js meshes, outside the tour's raycaster
      var ray = new T.Raycaster(), down = null;
      sc.canvas.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; });
      sc.canvas.addEventListener("pointerup", function (e) {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
        down = null;
        if (window.TOUR && window.TOUR.open >= 0) return;
        var r = sc.canvas.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), sc.camera);
        var live = []; items.forEach(function (it) { if (!it.got && it.g.visible) live = live.concat(it.pick); });
        var hits = ray.intersectObjects(live, false);
        if (hits.length) tap(hits[0].object.userData.hunt);
      });
      setTimeout(showChip, 1200);
      var GREY = new T.Color(0.8, 0.82, 0.86);
      function tick(now, wt) {          // wt = the world's clock: it stops while a question is on screen
        items.forEach(function (it) {
          if (!it.g.visible) return;
          var w = 0.5 + 0.5 * Math.sin(wt / 420 + it.k);
          it.halo.material.opacity = calm ? 0.8 : 0.55 + 0.45 * w;
          if (!calm) { it.spin.position.y = Math.sin(wt / 900 + it.k * 1.7) * 0.06; it.spin.rotation.y = Math.sin(wt / 1600 + it.k) * 0.35; }
          if (it.shakeAt) {             // wrong: a soft grey dim and a small shake
            var q = Math.min(1, (now - it.shakeAt) / 700);
            it.spin.position.x = q < 0.72 ? Math.sin(q / 0.72 * Math.PI * 6) * 0.08 * (1 - q / 0.72) : 0;
            it.face.material.color.copy(it.c0).lerp(GREY, 0.6 * (1 - q * q));
            it.halo.material.opacity *= 0.25 + 0.75 * q;
            if (q >= 1) { it.shakeAt = 0; it.spin.position.x = 0; it.face.material.color.copy(it.c0); }
          }
          if (it.goneAt && now >= it.goneAt) {
            var u = Math.min(1, (now - it.goneAt) / 650);
            it.spin.scale.setScalar(Math.max(0.001, 1 + 0.4 * Math.sin(Math.PI * u) - u));
            it.spin.position.y += u * 0.6;
            if (u >= 1) it.g.visible = false;
          }
        });
      }
      window.TOURHUNT = { found: function () { return found; }, items: function () { return items.map(function (it) { return { sq: it.sq, got: it.got }; }); }, tap: function (i) { tap(items[i]); } };
      return { tick: tick };
    })();

    /* ---- the story: the cloud put out the colours of the HQ; each station answered brings its area's colours back ---- */
    var tint = [], drained = 0, drainAt = 0, laughAt = 0, sg = [0, 0, 0, 0, 0, 0];
    function sector(p) {                 // the station whose direction is closest to this point
      var a = Math.atan2(p.x, -p.z), best = 0, bd = 9;
      for (var k = 0; k < total; k++) { var d = Math.abs(Math.atan2(Math.sin(a - ang(k)), Math.cos(a - ang(k)))); if (d < bd) { bd = d; best = k; } }
      return best;
    }
    world.updateMatrixWorld(true);
    world.traverse(function (o) {
      if (!o.isMesh || !o.material || o.material.map || !o.material.color || o.userData.hunt) return;
      var m = o.material.clone(); o.material = m;
      var c0 = m.color.clone(), l = c0.r * 0.3 + c0.g * 0.59 + c0.b * 0.11;
      tint.push({ m: m, c0: c0, gr: new T.Color(l, l, l).lerp(new T.Color(1, 1, 1), 0.3), k: sector(o.getWorldPosition(new T.Vector3())), g: -1 });
    });
    var told = !(window.Story && window.Story.data && (window.Story.data.chapters || {}).path2);
    if (told) drained = 1;
    else setTimeout(function () {
      function drain() { if (!drained) { drained = 1; drainAt = performance.now(); laughAt = drainAt; } }
      window.Story.chapter("path2", { last: "هيا نبدأ!", onSkip: drain, onLine: function (i, line) { if (line.who === "cloud") drain(); } }).then(drain);
    }, 1000);
    function tintTick(now, dt, st) {
      if (school) {
        for (var q = 0; q < total; q++) {
          // a station's colour comes back when its right card lands (tour-school.js makes it a wave from the lit spot)
          var w = st && st[q] && !(school.held && school.held(q)) ? 0 : (drained && now >= drainAt + q * 260 ? 1 : 0);
          sg[q] += (w - sg[q]) * Math.min(1, dt * 2.4);
        }
        school.grey(sg);
      }
      tint.forEach(function (t) {
        var want = st && st[t.k] ? 0 : (drained && now >= drainAt + t.k * 260 ? 1 : 0);
        var g = t.g < 0 ? want : t.g + (want - t.g) * Math.min(1, dt * 2.4);
        if (Math.abs(g - t.g) < 0.002) return;
        t.g = g; t.m.color.copy(t.c0).lerp(t.gr, g);
      });
      if (cloud && laughAt && !calm) {
        var q = (now - laughAt) / 900;
        if (q < 1) cloud.position.y = cloud.userData.y + Math.abs(Math.sin(q * Math.PI * 3)) * 0.5; else laughAt = 0;
      }
    }

    /* ---- every frame ---- */
    var last = 0, wt = 0, still = 0;
    (function frame(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      // while a question is on screen the world's clock eases to a stop: idle loops, the cloud and the shining tiles
      // hold still; a celebration already under way (a jump) still finishes
      still += ((asking() ? 1 : 0) - still) * Math.min(1, dt * 6);
      var wdt = dt * (1 - still); wt += wdt * 1000;
      mixers.forEach(function (a) { a.m.update(a.cur === "idle" || a.cur === "float" ? wdt : dt); });
      var st = window.TOUR && window.TOUR.done, open = window.TOUR ? window.TOUR.open : -1;
      var count = st ? st.filter(Boolean).length : 0;
      people.forEach(function (p) {
        if (p.fly) {
          // out of the teacher's book: pop out, fly on an arc (stretched at take-off and before landing), land with a squash
          var fu = (now - p.t0) / 1100;
          if (fu < 0) { p.hold.scale.setScalar(0.001); }
          else {
            if (!p.fly.out) { p.fly.out = 1; burst(p.fly.w, COLORS[p.id] || C.accent2, 10, 0.8); sfx("whoosh", 0.8 + 0.1 * p.k, 0.9); }
            fu = Math.min(1, fu);
            var fp = 0.35 * fu + 0.65 * FX.ease.inOutCubic(fu), fa = FX.arc(p.fly.from, p.fly.to, 1.3, fp);
            var fs = 0.25 + 0.75 * FX.ease.outCubic(Math.min(1, fu * 1.4)), str = 0.8 * Math.abs(1 - 2 * fu);
            p.hold.position.set(fa.x, fa.y, fa.z);
            p.hold.scale.set(fs * (1 - 0.08 * str), fs * (1 + 0.12 * str), fs);
            if (fu >= 1) { p.hold.position.copy(p.fly.to); p.fly = null; p.landAt = now; sfx("thud", 0.45); }
          }
        } else if (p.landAt) {
          var lq = Math.min(1, (now - p.landAt) / 480), ls = land(lq);
          p.hold.scale.set(ls.x, ls.y, 1);
          if (lq >= 1) { p.landAt = 0; p.hold.scale.setScalar(1); }
        } else {
          var g = Math.min(1, (now - p.t0) / 600), e = 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
          p.hold.scale.setScalar(Math.max(0.001, calm ? 1 : e));
        }
        if (!calm && !p.anim) p.jump.rotation.y = Math.sin(wt / 1500 + p.k + p.j) * 0.25;
        if (st && st[p.k] && !p.done && open < 0) {
          p.done = true;
          setTimeout(function () {
            if (!play(p.anim, "jump")) p.jumpAt = performance.now();
            p.jump.updateMatrixWorld(true);
            burst(p.jump.localToWorld(new T.Vector3(0, H * 0.9, 0)), COLORS[p.id] || C.accent2, 14, 1);
            if (!calm) {               // foley follows the jump: take-off after the wind-up, then the landing
              setTimeout(function () { sfx("whoosh", 1.1, 0.45); }, 300);              // the clip leaves the ground at 0.30 s (tools/hero_anim.py)
              setTimeout(function () { sfx("thud", 0.5); }, p.jumpAt ? 880 : 860);   // and lands at 0.86 s
            }
          }, p.j * 180);
        }
        if (p.jumpAt && now >= p.jumpAt) {   // no clips: a simple hop with a wind-up and a landing squash (x/y only)
          var q = Math.min(1, (now - p.jumpAt) / 1100), hy = 0, sx = 1, sy = 1;
          if (q < 0.15) { sy = 1 - 0.12 * Math.sin(q / 0.15 * Math.PI / 2); sx = 1 + 0.06 * Math.sin(q / 0.15 * Math.PI / 2); }
          else if (q < 0.8) { var hq = (q - 0.15) / 0.65; hy = 4 * hq * (1 - hq) * 0.5; sy = 1 + 0.1 * Math.abs(1 - 2 * hq); sx = 1 - 0.07 * Math.abs(1 - 2 * hq); }
          else { var lz = land((q - 0.8) / 0.2); sx = lz.x; sy = lz.y; }
          p.jump.position.y = hy; p.jump.scale.set(sx, sy, 1);
          if (q >= 1) { p.jumpAt = 0; p.jump.position.y = 0; p.jump.scale.setScalar(1); }
        }
      });
      hunt.tick(now, wt);
      tintTick(now, dt, st);
      floaters.forEach(function (m) { if (!calm) { m.rotation.z += m.userData.spin * wdt; m.position.y = m.userData.y + Math.sin(wt / 1700 + m.userData.k) * 0.15; } });
      // the cloud: smaller with every answer; it flees when all are done
      if (cloud && !cloudGone) {
        var want = (cloud.userData.s0 || 1.25) * (1 - 0.1 * count);
        cloud.userData.s += (want - cloud.userData.s) * Math.min(1, dt * 3);
        cloud.scale.setScalar(cloud.userData.s);
        if (!calm) cloud.position.y = cloud.userData.y + Math.sin(wt / 1300) * 0.12;
      }
      if (st && count === st.length && !allDone && open < 0) {
        allDone = true;
        setTimeout(function () {
          if (cloud) {
            var c0 = cloud.position.clone(); cloudGone = true;
            burst(c0, "#ffffff", 28, 1.6); burst(c0, C.accent2, 12, 1.2);
            // it flees on an arc, faster and faster (ease-in), out through the big window on the left; reduced motion: it fades in place
            var out = school ? new T.Vector3(-6.4, 2.1, 0.2) : c0.clone().add(new T.Vector3(0, 3, 0));
            var t0 = performance.now(), dur = calm ? 500 : 1500, s0 = cloud.userData.s;
            if (!calm) sfx("whoosh", 1.6, 1.0);
            (function flee(n) {
              var u = Math.min(1, (n - t0) / dur);
              if (!calm) { var fa = FX.arc(c0, out, 1.1, FX.ease.inCubic(u)); cloud.position.set(fa.x, fa.y, fa.z); }
              cloud.scale.setScalar(Math.max(0.001, s0 * (1 - (calm ? u : 0.8 * FX.ease.inCubic(u)))));
              if (u < 1) requestAnimationFrame(flee); else cloud.visible = false;
            })(t0);
            if (window.Story) setTimeout(function () { window.Story.outro("path2", { last: "حسنًا" }); }, 1300);
          }
          people.forEach(function (p, i) {
            setTimeout(function () {
              play(p.anim, "jump");
              p.jump.updateMatrixWorld(true);
              burst(p.jump.localToWorld(new T.Vector3(0, H * 0.9, 0)), COLORS[p.id] || C.accent2, 10, 1.2);
            }, 500 + i * 160);
          });
          if (!calm) { setTimeout(function () { sfx("whoosh", 1.2, 0.6); }, 680); setTimeout(function () { sfx("thud", 0.7); }, 1550); }
          if (U.confetti) U.confetti(3200);
        }, 700);
      }
      for (var b = bursts.length - 1; b >= 0; b--) {
        var B = bursts[b], u = Math.min(1, (now - B.t0) / 1100);
        B.bits.forEach(function (sp) {
          var v = sp.userData.v;
          sp.position.set(B.pos.x + v.x * u * 1.5, B.pos.y + v.y * u * 1.7 - 1.3 * u * u, B.pos.z + v.z * u * 1.5);
          sp.material.rotation = u * 3;
        });
        B.mat.opacity = 1 - u * u;
        if (u >= 1) { B.bits.forEach(function (sp) { sc.object3D.remove(sp); }); B.mat.dispose(); bursts.splice(b, 1); }
      }
      requestAnimationFrame(frame);
    })(performance.now());
  }
  whenScene(add);
})();
