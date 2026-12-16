/* game3d.js : the game of a path as a 3D scene (A-Frame / three.js).
   The heroes stand on a round training ground; the pupil taps floating cards:
     choose  tap the right cards: they fly to the hero; a wrong card shakes
     sort    tap a card, then tap the hero (or the name) it belongs to
     order   tap the cards in order: each one flies onto the next numbered stand
   Names above the heroes are HTML (Arabic stays sharp at any size) and are buttons in sort levels.
   game.js (the 2D drag game) stays as the fallback: no WebGL, the library does not load, or ?flat=1.
   Copied into site/ by tools/site_post.py (project-local; the skill's templates are not changed). */
(function () {
  "use strict";
  var U = window.UI;
  if (!U) return;
  var S = U.data, $ = U.$, ID = S.identity || {}, C = U.C, col = U.color;
  var n = parseInt(U.param("path"), 10);
  var paths = S.paths || [];
  var P = paths.filter(function (p) { return p.n === n && p.activity && p.activity.levels; })[0]
       || (isNaN(n) ? paths.filter(function (p) { return p.activity && p.activity.levels; })[0] : null);
  if (!P || !$("go")) return;

  var AFRAME_URLS = [
    "https://cdn.jsdelivr.net/npm/aframe@1.6.0/dist/aframe-v1.6.0.min.js",
    "https://aframe.io/releases/1.6.0/aframe.min.js"
  ];
  var HEAD = '"' + ((ID.fonts && ID.fonts.heading) || "IBM Plex Sans Arabic") + '", "Segoe UI", Tahoma, sans-serif';
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var EYE = 1.6, PITCH = -16, FOV = 58, HERO_Z = -3.9, HERO_H = 1.25, CARD_D = 1.5, SLOT_Z = -2.9;
  var DEG = Math.PI / 180;
  var A = P.activity, LV = A.levels, total = LV.length;
  var KIND = { choose: "اختر", sort: "صنّف", order: "رتّب" };
  var HERO = {
    circle: { shape: "دائرة", name: "كابتن دائرة", color: "#F87171" },
    triangle: { shape: "مثلث", name: "سَهْم", color: "#34D399" },
    square: { shape: "مربع", name: "دِرْع", color: "#A78BFA" },
    rectangle: { shape: "مستطيل", name: "جِسْر", color: "#FB923C" },
    parallelogram: { shape: "متوازي أضلاع", name: "زَلّاج", color: "#22D3EE" },
    hexagon: { shape: "شكل سداسي", name: "بَنّاء", color: "#FACC15" },
    trapezoid: { shape: "شبه منحرف", name: "قَفّاز", color: "#F472B6" }
  };
  // words that point to a hero (hero names first, then shape names; "مستطيل" before "مربع")
  var WORDS = [["كابتن دائرة", "circle"], ["سَهْم", "triangle"], ["دِرْع", "square"], ["جِسْر", "rectangle"], ["زَلّاج", "parallelogram"],
    ["بَنّاء", "hexagon"], ["قَفّاز", "trapezoid"], ["متوازي", "parallelogram"], ["سداسي", "hexagon"], ["منحرف", "trapezoid"],
    ["مستطيل", "rectangle"], ["مربع", "square"], ["مثلث", "triangle"], ["دائرة", "circle"]];
  function plain(s) { return String(s || "").replace(/[ً-ْٰـ]/g, ""); }
  function heroIn(text) {
    var t = plain(text);
    for (var i = 0; i < WORDS.length; i++) if (t.indexOf(plain(WORDS[i][0])) >= 0) return WORDS[i][1];
    return null;
  }
  function heroesOf(L) {
    if (L.type === "sort") return L.bins.map(function (b, i) { return heroIn(b) || ["circle", "triangle", "square", "rectangle"][i % 4]; });
    return [heroIn(L.prompt) || "circle"];
  }
  // a level whose bins are plain shape names is the "match the name" level: names shown, heroes appear when found
  function isNameLevel(L) {
    return L.type === "sort" && L.bins.every(function (b) { return Object.keys(HERO).some(function (k) { return plain(HERO[k].shape) === plain(b).trim(); }); });
  }

  /* ---------- flat shapes for the shape symbols (same look as extras.js) ---------- */
  var INK = "#334155", RED = "#EF4444", BLUE = "#3B82F6", GREEN = "#22C55E", WHITE = "#FFFFFF";
  var GL = {
    "⚪": ["circle", WHITE, 1], "🔴": ["circle", RED, 1], "🟢": ["circle", GREEN, 1], "🔵": ["circle", BLUE, 1], "●": ["circle", INK, .85],
    "⬛": ["square", INK, 1], "⬜": ["square", WHITE, 1], "■": ["square", INK, .85], "◼": ["square", INK, .75],
    "◾": ["square", INK, .58], "◽": ["square", WHITE, .58], "▪": ["square", INK, .45],
    "🟥": ["square", RED, 1], "🟦": ["square", BLUE, 1], "🔷": ["diamond", BLUE, 1],
    "🔺": ["triUp", RED, 1], "🔻": ["triDown", RED, 1], "▲": ["triUp", INK, 1], "▼": ["triDown", INK, 1],
    "◀": ["triLeft", INK, 1], "▶": ["triRight", INK, 1], "▬": ["rectH", INK, 1], "▮": ["rectV", INK, 1], "▭": ["rectH", WHITE, 1],
    "⬡": ["hexagon", WHITE, 1], "⏢": ["trapezoid", WHITE, 1], "▱": ["parallelogram", WHITE, 1]
  };
  var PTS = {
    square: [[3, 3], [21, 3], [21, 21], [3, 21]], diamond: [[12, 1.5], [22.5, 12], [12, 22.5], [1.5, 12]],
    triUp: [[12, 2.5], [22.5, 20.5], [1.5, 20.5]], triDown: [[1.5, 3.5], [22.5, 3.5], [12, 21.5]],
    triLeft: [[21, 1.5], [21, 22.5], [3, 12]], triRight: [[3, 1.5], [3, 22.5], [21, 12]],
    rectH: [[1, 6.5], [23, 6.5], [23, 17.5], [1, 17.5]], rectV: [[6.5, 1], [17.5, 1], [17.5, 23], [6.5, 23]],
    hexagon: [[6.5, 2.5], [17.5, 2.5], [23, 12], [17.5, 21.5], [6.5, 21.5], [1, 12]],
    trapezoid: [[7, 5], [17, 5], [23, 19], [1, 19]], parallelogram: [[7, 5], [23, 5], [17, 19], [1, 19]]
  };
  function glyph(e) { var k = String(e || "").replace(/️/g, "").trim(); return GL[k] ? k : null; }
  function drawShape(g, key, cx, cy, size) {
    var d = GL[key], s = d[2], u = size / 24;
    g.save(); g.translate(cx - 12 * u, cy - 12 * u); g.beginPath();
    if (d[0] === "circle") g.arc(12 * u, 12 * u, 10 * s * u, 0, 7);
    else PTS[d[0]].forEach(function (p, i) { var x = (12 + (p[0] - 12) * s) * u, y = (12 + (p[1] - 12) * s) * u; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath(); g.fillStyle = d[1]; g.fill();
    g.lineJoin = "round"; g.lineWidth = Math.max(3, 1.4 * u); g.strokeStyle = d[1] === WHITE ? INK : "rgba(15,23,42,.35)"; g.stroke();
    g.restore();
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function fit(g, text, max, size, min) { var fs = size; do { g.font = "700 " + fs + "px " + HEAD; fs -= 2; } while (g.measureText(text).width > max && fs > min); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* ---------- start: 3D when it can, otherwise the 2D game ---------- */
  function webglOK() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  var go3d = U.param("flat") !== "1" && webglOK();
  var ready = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.crossOrigin = "anonymous";
      s.onload = res; s.onerror = function () { s.remove(); rej(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function loadLibs() {
    if (window.AFRAME) return Promise.resolve();
    return loadScript(AFRAME_URLS[0]).catch(function () { return loadScript(AFRAME_URLS[1]); })
      .then(function () { return document.fonts && document.fonts.load ? Promise.race([document.fonts.load("700 40px " + HEAD), new Promise(function (r) { setTimeout(r, 2500); })]) : null; });
  }
  if (go3d) {
    ready = loadLibs(); ready.catch(function () { /* handled on start */ });
    // tap instructions for the 3D game, and a way to the flat game
    var how = $("i-how");
    if (how) {
      how.innerHTML = "";
      ["اضغط على البطاقة لتختارها.", "في «صنّف» و«صِل»: اضغط على البطاقة، ثم على البطل أو الاسم.", "أعد الأسماء إلى الأبطال لتجمع النجوم."]
        .forEach(function (t) { how.appendChild(U.el("li", "", t)); });
    }
    var flatBtn = U.el("button", "btn block ghost g3-flatlink", "العب بالبطاقات المسطّحة");
    flatBtn.type = "button";
    flatBtn.addEventListener("click", function () { go3d = false; $("go").click(); });
    $("go").parentNode.insertBefore(flatBtn, $("go").nextSibling);
  }
  window.addEventListener("click", function (e) {
    if (!go3d) return;
    var g = e.target && e.target.closest && e.target.closest("#go");
    if (!g) return;
    e.stopImmediatePropagation(); e.preventDefault();
    start();
  }, true);

  var G = { lv: 0, stars: [], miss: 0, done: 0, need: 1, sel: null, busy: true, mode: null };
  var T = null, sceneEl = null, camEl = null, stage = null, keysBox = null;
  var tweens = [], picks = [], cards = [], targets = [], slots = [], level = null, cloud = null, decor = [], models = {};
  var RAY = null, V = null;

  function start() {
    var flatLink = document.querySelector(".g3-flatlink"); if (flatLink) flatLink.hidden = true;
    $("intro").hidden = true; $("play").hidden = false;
    document.body.classList.add("g3");
    stage = U.el("div", "g3-stage"); stage.id = "g3-stage";
    $("play").appendChild(stage);
    keysBox = U.el("div", "g3-keys"); keysBox.id = "g3-keys";
    keysBox.setAttribute("role", "group"); keysBox.setAttribute("aria-label", "أزرار اللعب");
    $("level").appendChild(keysBox);
    $("l-kind").textContent = KIND[LV[0].type] || ""; $("l-prompt").textContent = LV[0].prompt;
    say("نجهّز ساحة التدريب…");
    size();
    var timeout = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, 20000); });
    Promise.race([ready, timeout]).then(build).then(function () { G.mode = "3d"; begin(0); }).catch(fail);
  }
  function fail(err) {
    if (window.console) console.warn("game3d: flat game instead", err);
    go3d = false; G.mode = "flat";
    if (sceneEl && sceneEl.parentNode) try { sceneEl.parentNode.removeChild(sceneEl); } catch (e) { /* ignore */ }
    if (stage) stage.remove(); if (keysBox) keysBox.remove();
    document.body.classList.remove("g3");
    $("intro").hidden = false; $("play").hidden = true; say("");
    $("go").click();
  }
  function size() {
    if (!stage) return;
    var top = stage.getBoundingClientRect().top + (window.scrollY || 0);
    var h = Math.round(Math.max(340, Math.min(980, window.innerHeight - top - 12)));
    stage.style.height = h + "px";
    if (sceneEl && sceneEl.hasLoaded && sceneEl.resize) sceneEl.resize();
  }
  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (G.mode !== "3d") return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { size(); layout(); }, 120);
  });

  /* ---------- the scene ---------- */
  function build() {
    T = AFRAME.THREE; RAY = new T.Raycaster(); V = new T.Vector3();
    if (!AFRAME.components["g3-loop"]) AFRAME.registerComponent("g3-loop", { tick: function () { step(performance.now()); } });
    sceneEl = document.createElement("a-scene");
    sceneEl.setAttribute("embedded", "");
    sceneEl.setAttribute("renderer", "antialias: true; colorManagement: true; maxCanvasWidth: 1600; maxCanvasHeight: 1600");
    sceneEl.setAttribute(AFRAME.components["xr-mode-ui"] ? "xr-mode-ui" : "vr-mode-ui", "enabled: false");
    sceneEl.setAttribute("loading-screen", "enabled: false");
    sceneEl.setAttribute("device-orientation-permission-ui", "enabled: false");
    sceneEl.setAttribute("background", "color: " + C.bg);
    sceneEl.setAttribute("fog", "type: linear; color: " + C.bg + "; near: 16; far: 44");
    sceneEl.setAttribute("g3-loop", "");
    var hemi = document.createElement("a-entity");
    hemi.setAttribute("light", "type: hemisphere; color: #ffffff; groundColor: " + col.mix(C.bg, C.ink, 0.25) + "; intensity: 1.6");
    sceneEl.appendChild(hemi);
    var sun = document.createElement("a-entity");
    sun.setAttribute("light", "type: directional; color: #ffffff; intensity: 1.4");
    sun.setAttribute("position", "1.5 4 3");
    sceneEl.appendChild(sun);
    camEl = document.createElement("a-entity");
    camEl.setAttribute("camera", "fov: " + FOV + "; near: 0.05; far: 120");
    camEl.setAttribute("position", "0 " + EYE + " 0");
    camEl.setAttribute("rotation", PITCH + " 0 0");
    sceneEl.appendChild(camEl);
    stage.appendChild(sceneEl);
    return new Promise(function (res) {
      if (sceneEl.hasLoaded) res(); else sceneEl.addEventListener("loaded", function () { res(); }, { once: true });
    }).then(function () {
      size(); world(); wireInput();
      return loadModels();
    });
  }
  function tex(cv) {
    var t = new T.CanvasTexture(cv);
    if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function flatMat(opts) {
    var m = new T.MeshBasicMaterial(opts);
    m.toneMapped = false;
    return m;
  }
  function world() {
    var root = sceneEl.object3D;
    // sky: light blue at the top, the page colour at the horizon
    var sc = canvas(8, 256), sg = sc.getContext("2d"), gr = sg.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, col.mix(C.accent, "#ffffff", 0.62)); gr.addColorStop(0.36, col.mix(C.accent, "#ffffff", 0.86));
    gr.addColorStop(0.5, C.bg); gr.addColorStop(1, C.bg);
    sg.fillStyle = gr; sg.fillRect(0, 0, 8, 256);
    var sky = new T.Mesh(new T.SphereGeometry(80, 32, 16), flatMat({ map: tex(sc), side: T.BackSide, fog: false, depthWrite: false }));
    root.add(sky);
    var ground = new T.Mesh(new T.CircleGeometry(50, 64), flatMat({ color: col.mix(C.bg, C.accent, 0.10) }));
    ground.rotation.x = -Math.PI / 2; root.add(ground);
    // the training ground: a white disc with a honey rim and a dashed blue ring
    var pc = canvas(1024, 1024), pg = pc.getContext("2d");
    pg.fillStyle = C.surface; pg.beginPath(); pg.arc(512, 512, 512, 0, 7); pg.fill();
    pg.lineWidth = 46; pg.strokeStyle = C.accent2; pg.beginPath(); pg.arc(512, 512, 488, 0, 7); pg.stroke();
    pg.lineWidth = 12; pg.strokeStyle = col.mix(C.surface, C.accent, 0.35); pg.setLineDash([36, 26]);
    pg.beginPath(); pg.arc(512, 512, 395, 0, 7); pg.stroke(); pg.setLineDash([]);
    pg.fillStyle = col.mix(C.surface, C.accent, 0.06); pg.beginPath(); pg.arc(512, 512, 250, 0, 7); pg.fill();
    var plat = new T.Mesh(new T.CircleGeometry(3.4, 96), flatMat({ map: tex(pc) }));
    plat.rotation.x = -Math.PI / 2; plat.position.set(0, 0.004, HERO_Z + 0.5); root.add(plat);
    // flat plane shapes floating far away (plates only, they never turn to show a side)
    [["tri", -2.4, 2.45, -10, 0.55, "#34D399"], ["circle", 2.3, 2.75, -11, 0.45, "#F87171"], ["square", -0.6, 3.05, -12.5, 0.42, "#A78BFA"],
      ["hex", 1.0, 2.25, -9.5, 0.36, "#FACC15"], ["rect", 3.9, 2.15, -10.5, 0.4, "#FB923C"], ["tri", -4.3, 2.05, -11, 0.45, "#22D3EE"],
      ["circle", -1.7, 1.95, -13, 0.34, "#F472B6"], ["square", 4.8, 3.1, -13, 0.4, "#34D399"]].forEach(function (d, i) {
      var geo = d[0] === "tri" ? new T.CircleGeometry(d[4], 3) : d[0] === "hex" ? new T.CircleGeometry(d[4], 6)
        : d[0] === "circle" ? new T.CircleGeometry(d[4], 40) : d[0] === "rect" ? new T.PlaneGeometry(d[4] * 2.6, d[4] * 1.3)
        : new T.PlaneGeometry(d[4] * 1.7, d[4] * 1.7);
      var m = new T.Mesh(geo, flatMat({ color: col.mix(d[5], "#ffffff", 0.2), transparent: true, opacity: 0.92, side: T.DoubleSide }));
      m.position.set(d[1], d[2], d[3]);
      if (d[0] === "tri") m.rotation.z = Math.PI / 2;
      m.userData = { y: d[2], k: i, spin: (i % 2 ? 1 : -1) * (0.08 + 0.03 * i) };
      root.add(m); decor.push(m);
    });
  }
  function loadModels() {
    var need = { cloud: true };
    LV.forEach(function (L) { heroesOf(L).forEach(function (h) { need[h] = true; }); });
    var Loader = T.GLTFLoader || (window.THREE && window.THREE.GLTFLoader);
    var ids = Object.keys(need);
    if (!Loader) return Promise.resolve();
    var loader = new Loader();
    var jobs = ids.map(function (id) {
      return new Promise(function (res) {
        loader.load("models/" + id + ".glb", function (g) { models[id] = g.scene; res(); }, undefined, function () { res(); });
      });
    });
    var all = Promise.all(jobs);
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 12000); })]).then(function () {
      if (models.cloud && !cloud) makeCloud();
    });
  }
  /* a hero standing on the ground, HERO_H tall, centred, facing the camera */
  function heroModel(id) {
    var w = new T.Group(), src = models[id];
    if (src) {
      var obj = src.clone(true);
      obj.updateMatrixWorld(true);
      var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3()), s = HERO_H / (sz.y || 1);
      obj.scale.setScalar(s);
      obj.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
      w.add(obj); w.userData.w = sz.x * s;
    } else { // no model: the hero picture on a card
      var m = new T.Mesh(new T.PlaneGeometry(HERO_H * 0.8, HERO_H), flatMat({ transparent: true, side: T.DoubleSide }));
      new T.TextureLoader().load("img/heroes/" + id + ".webp", function (t) {
        if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace;
        m.material.map = t; m.material.needsUpdate = true;
        var a = t.image.width / t.image.height; m.scale.x = a / 0.8;
      });
      m.position.y = HERO_H / 2; w.add(m); w.userData.w = HERO_H * 0.8;
    }
    return w;
  }
  function makeCloud() {
    var obj = models.cloud.clone(true);
    obj.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3()), s = 1.5 / (sz.x || 1);
    obj.scale.setScalar(s);
    obj.position.set(-(box.min.x + box.max.x) / 2 * s, -(box.min.y + box.max.y) / 2 * s, -(box.min.z + box.max.z) / 2 * s);
    cloud = new T.Group(); cloud.add(obj);
    cloud.position.set(0, 2.2, -6.2);
    cloud.userData = { y: 2.2, s: 1 };
    sceneEl.object3D.add(cloud);
  }

  /* ---------- animation ---------- */
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function easeBack(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function tw(dur, fn, done) {
    if (U.reduced()) dur = Math.min(dur, 180);
    tweens.push({ t0: performance.now(), dur: dur, fn: fn, done: done });
  }
  function step(now) {
    for (var i = tweens.length - 1; i >= 0; i--) {
      var t = tweens[i];
      if (!t) continue;
      var p = Math.min(1, (now - t.t0) / t.dur);
      t.fn(p);
      if (p >= 1) { tweens.splice(tweens.indexOf(t), 1); if (t.done) t.done(); }
    }
    var calm = U.reduced();
    if (!calm) {
      targets.forEach(function (t, k) {
        t.bob.position.y = Math.sin(now / 520 + k * 1.3) * 0.03;
        t.bob.rotation.y = Math.sin(now / 1500 + k) * 0.22;
      });
      cards.forEach(function (c, k) { if (c.state === "pool" && c !== G.sel) c.mesh.position.y = c.base.y + Math.sin(now / 650 + k * 0.9) * 0.008; });
      decor.forEach(function (m) { m.rotation.z += m.userData.spin * 0.016; m.position.y = m.userData.y + Math.sin(now / 1800 + m.userData.k) * 0.08; });
      if (cloud && cloud.visible) { cloud.position.x = Math.sin(now / 2600) * 0.35; }
    }
    placeNames();
  }

  /* ---------- picking (a tap, not a drag) ---------- */
  function wireInput() {
    var cv = sceneEl.canvas, sx = 0, sy = 0, down = false;
    cv.style.touchAction = "manipulation";
    cv.addEventListener("pointerdown", function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    cv.addEventListener("pointerup", function (e) {
      if (!down) return; down = false;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14) return;
      var hit = pickAt(e.clientX, e.clientY);
      if (hit) hit.userData.onPick();
    });
    cv.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      cv.style.cursor = pickAt(e.clientX, e.clientY) ? "pointer" : "";
    });
  }
  function pickAt(x, y) {
    var cv = sceneEl.canvas, r = cv.getBoundingClientRect();
    var ndc = new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    RAY.setFromCamera(ndc, sceneEl.camera);
    var live = picks.filter(function (m) { return m.userData.live && m.userData.live(); });
    var hits = RAY.intersectObjects(live, false);
    return hits.length ? hits[0].object : null;
  }

  /* ---------- screen helpers ---------- */
  function frame() {
    var cv = sceneEl.canvas, a = cv.clientWidth / Math.max(1, cv.clientHeight);
    return { a: a, th: Math.tan(FOV * DEG / 2), w: cv.clientWidth, h: cv.clientHeight };
  }
  function camObj() { return camEl.object3D; }
  function toScreen(obj, y) {
    obj.updateMatrixWorld(true);
    V.set(0, y || 0, 0); obj.localToWorld(V); V.project(sceneEl.camera);
    var f = frame();
    return { x: (V.x + 1) / 2 * f.w, y: (1 - V.y) / 2 * f.h, z: V.z };
  }

  /* ---------- cards ---------- */
  var CW = 300;
  function drawCard(c) {
    var g = c.cv.getContext("2d"), st = c.look;
    g.clearRect(0, 0, CW, CW);
    var x = 12, y = 10, w = CW - 24, h = CW - 30, r = 46;
    g.save(); g.shadowColor = "rgba(15,23,42,.24)"; g.shadowBlur = 16; g.shadowOffsetY = 7;
    rr(g, x, y, w, h, r); g.fillStyle = st === "sel" ? col.mix(C.surface, C.accent, 0.1) : st === "ok" ? col.mix(C.surface, C.ok, 0.12) : C.surface; g.fill(); g.restore();
    g.save(); rr(g, x, y, w, h, r); g.clip(); g.fillStyle = C.accent2; g.fillRect(x, y, w, 18); g.restore();
    var bw = st === "sel" || st === "bad" ? 12 : st === "ok" ? 9 : 3;
    var bc = st === "sel" ? C.accent : st === "bad" ? C.bad : st === "ok" ? C.ok : col.mix(C.surface, C.ink, 0.14);
    rr(g, x + bw / 2, y + bw / 2, w - bw, h - bw, r - bw / 2); g.lineWidth = bw; g.strokeStyle = bc; g.stroke();
    var k = glyph(c.item.emoji);
    if (k) drawShape(g, k, CW / 2, 122, 128);
    else {
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "120px " + EMOJI_FONT;
      g.fillText(c.item.emoji || "⭐", CW / 2, 126);
    }
    g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = col.ensure(C.ink, C.surface, 7);
    fit(g, c.item.label, w - 34, 50, 26);
    g.fillText(c.item.label, CW / 2, 228);
    if (c.tex) c.tex.needsUpdate = true;
  }
  function makeCard(item, i) {
    var c = { item: item, i: i, cv: canvas(CW, CW), look: "", state: "pool", base: { x: 0, y: 0, z: -CARD_D }, s: 0.4 };
    drawCard(c);
    c.tex = tex(c.cv);
    c.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), flatMat({ map: c.tex, transparent: true, depthWrite: false, side: T.DoubleSide }));
    c.mesh.renderOrder = 5;
    c.mesh.userData = { onPick: function () { tapCard(c); }, live: function () { return c.state === "pool" && !G.busy; } };
    camObj().add(c.mesh);
    picks.push(c.mesh);
    return c;
  }
  function look(c, st, ms) {
    c.look = st; drawCard(c);
    if (ms) setTimeout(function () { if (c.look === st) { c.look = c === G.sel ? "sel" : ""; drawCard(c); } }, ms);
  }
  /* grid in the lower part of the view, in camera space; the first card on the right (Arabic order) */
  function layoutCards() {
    if (!cards.length) return;
    var f = frame(), L = LV[G.lv], D = CARD_D;
    var top = L.type === "order" ? -0.44 : -0.28, bot = -0.97, nC = cards.length;
    var W = 1.9 * D * f.th * f.a, H = (top - bot) * D * f.th, best = null;
    for (var cols = 1; cols <= nC; cols++) {
      var rows = Math.ceil(nC / cols), cw = W / cols, ch = H / rows, s = Math.min(cw * 0.88, ch * 0.9, 0.62);
      if (!best || s > best.s + 0.005) best = { cols: cols, rows: rows, cw: cw, ch: ch, s: s };
    }
    var yTop = top * D * f.th;
    cards.forEach(function (c, k) {
      var row = Math.floor(k / best.cols), colk = k % best.cols;
      var inRow = Math.min(best.cols, nC - row * best.cols);
      c.base = { x: ((inRow - 1) / 2 - colk) * best.cw, y: yTop - (row + 0.5) * best.ch, z: -D };
      c.s = best.s;
      if (c.state === "pool") {
        var lift = c === G.sel ? 0.05 : 0;
        c.mesh.position.set(c.base.x, c.base.y + lift, c.base.z + (lift ? 0.12 : 0));
        c.mesh.scale.setScalar(c.s * (lift ? 1.08 : 1));
      }
    });
  }
  /* fly a card (camera child) to a point in the world, then hand it to `parent` keeping its place */
  function fly(c, parent, local, size, then) {
    c.state = "flying";
    var cam = camObj();
    parent.updateMatrixWorld(true);
    var dest = parent.localToWorld(local.clone());
    cam.updateMatrixWorld(true);
    var to = cam.worldToLocal(dest), from = c.mesh.position.clone(), s0 = c.mesh.scale.x;
    // final scale in camera space: world size / (scale of the parent in the world)
    tw(760, function (p) {
      var e = easeIO(p);
      c.mesh.position.lerpVectors(from, to, e);
      c.mesh.position.y += Math.sin(Math.PI * e) * 0.32;
      c.mesh.scale.setScalar(s0 + (size - s0) * e);
      c.mesh.rotation.y = e * Math.PI * 2;
    }, function () {
      c.mesh.rotation.y = 0;
      parent.attach(c.mesh);
      c.state = "placed";
      if (then) then();
    });
  }
  function shake(obj) {
    var x0 = obj.position.x;
    tw(460, function (p) { obj.position.x = x0 + Math.sin(p * Math.PI * 6) * 0.045 * (1 - p); }, function () { obj.position.x = x0; });
  }

  /* ---------- heroes (targets) ---------- */
  function makeTarget(id, k, L, nameLevel) {
    var t = { id: id, k: k, named: nameLevel, hidden: nameLevel, nameLevel: nameLevel, count: 0, cap: 0 };
    t.label = L.type === "sort" ? (nameLevel ? L.bins[k] : HERO[id].shape) : HERO[id].shape;
    t.binName = L.type === "sort" ? L.bins[k] : HERO[id].shape;
    t.group = new T.Group(); t.jump = new T.Group(); t.bob = new T.Group();
    t.group.add(t.jump); t.jump.add(t.bob);
    t.model = heroModel(id); t.bob.add(t.model); t.w = t.model.userData.w || 0.9;
    var shc = canvas(128, 128), sg = shc.getContext("2d"), rg = sg.createRadialGradient(64, 64, 6, 64, 64, 64);
    rg.addColorStop(0, "rgba(15,23,42,.30)"); rg.addColorStop(1, "rgba(15,23,42,0)");
    sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
    t.shadow = new T.Mesh(new T.CircleGeometry(0.5, 32), flatMat({ map: tex(shc), transparent: true, depthWrite: false }));
    t.shadow.rotation.x = -Math.PI / 2; t.shadow.position.y = 0.008; t.jump.add(t.shadow);
    t.ring = new T.Mesh(new T.RingGeometry(0.5, 0.6, 48), flatMat({ color: C.accent2, transparent: true, opacity: 0.9, depthWrite: false }));
    t.ring.rotation.x = -Math.PI / 2; t.ring.position.y = 0.012; t.group.add(t.ring);
    t.got = new T.Group(); t.group.add(t.got);
    t.hit = new T.Mesh(new T.PlaneGeometry(1.1, 1.9), flatMat({ transparent: true, opacity: 0, depthWrite: false }));
    t.hit.position.y = 0.95; t.group.add(t.hit);
    t.hit.userData = { onPick: function () { tapTarget(t); }, live: function () { return L.type === "sort" && !G.busy; } };
    picks.push(t.hit);
    if (t.hidden) { t.jump.scale.setScalar(0.001); t.shadow.visible = false; }
    // the name above the hero: HTML, a button in sort levels
    var el = document.createElement(L.type === "sort" ? "button" : "div");
    el.className = "g3-name";
    if (L.type === "sort") {
      el.type = "button";
      el.addEventListener("click", function () { tapTarget(t); });
    } else el.setAttribute("aria-hidden", "true");
    stage.appendChild(el); t.el = el;
    nameText(t);
    sceneEl.object3D.add(t.group);
    return t;
  }
  function nameText(t) {
    t.el.classList.toggle("unknown", !t.named);
    t.el.textContent = t.named ? t.label : "؟";
    if (t.el.tagName === "BUTTON") t.el.setAttribute("aria-label", t.nameLevel ? "الاسم: " + t.label : "البطل الذي جسمه " + HERO[t.id].shape);
  }
  function placeNames() {
    if (!stage || !targets.length || !sceneEl || !sceneEl.camera) return;
    targets.forEach(function (t) {
      var p = toScreen(t.group, HERO_H + 0.1 + t.jump.position.y);
      t.el.style.transform = "translate(" + Math.round(p.x) + "px," + Math.round(p.y) + "px) translate(-50%,-100%)";
    });
  }
  function layoutTargets() {
    var f = frame(), m = targets.length;
    var half = 4.1 * f.th * f.a;
    var sp = Math.min(1.45, (half * 2 * 0.92) / m);
    var maxW = Math.max.apply(null, targets.map(function (t) { return t.w; }).concat([0.6]));
    var hs = Math.min(1, (sp * 0.94) / maxW);
    targets.forEach(function (t, k) {
      t.group.position.set(((m - 1) / 2 - k) * sp, 0, HERO_Z);
      t.group.scale.setScalar(hs); t.sp = sp; t.hs = hs;
      var mw = Math.max(64, sp / (2 * half) * f.w - 6);
      t.el.style.maxWidth = mw + "px";
      t.el.classList.toggle("tight", mw < 112);
    });
  }
  function readyRings(on) {
    var L = LV[G.lv];
    targets.forEach(function (t) {
      t.ring.material.color.set(on ? C.accent : C.accent2);
      t.ring.material.opacity = L.type === "sort" || L.type === "choose" ? 0.9 : 0.5;
      t.el.classList.toggle("ready", !!on);
    });
  }
  function celebrate(t, delay) {
    setTimeout(function () {
      if (t.hidden) showHero(t);
      var y0 = 0;
      tw(900, function (p) {
        t.jump.position.y = y0 + Math.sin(Math.PI * p) * 0.55;
        t.jump.rotation.y = easeIO(p) * Math.PI * 2;
      }, function () { t.jump.position.y = 0; t.jump.rotation.y = 0; });
    }, delay || 0);
  }
  function showHero(t) {
    t.hidden = false; t.shadow.visible = true;
    tw(620, function (p) { t.jump.scale.setScalar(Math.max(0.001, easeBack(p))); }, function () { t.jump.scale.setScalar(1); });
  }
  function nod(t) {
    tw(500, function (p) { t.jump.rotation.y = Math.sin(p * Math.PI * 4) * 0.35 * (1 - p); }, function () { t.jump.rotation.y = 0; });
  }
  function cloudAway() {
    if (!cloud) return;
    var y0 = cloud.position.y;
    tw(1100, function (p) { var e = easeIO(p); cloud.position.y = y0 + e * 1.4; cloud.scale.setScalar(Math.max(0.001, 1 - e)); }, function () { cloud.visible = false; });
  }
  function cloudBack() {
    if (!cloud) return;
    cloud.visible = true; cloud.position.y = cloud.userData.y + 0.8; cloud.scale.setScalar(0.001);
    tw(900, function (p) { var e = easeOut(p); cloud.position.y = cloud.userData.y + 0.8 * (1 - e); cloud.scale.setScalar(Math.max(0.001, e)); });
  }

  /* ---------- order stands ---------- */
  function drawSlot(s) {
    var g = s.cv.getContext("2d"), W = 256;
    g.clearRect(0, 0, W, W);
    var next = s.k === G.done && LV[G.lv].type === "order";
    rr(g, 14, 30, W - 28, W - 44, 40);
    g.fillStyle = next ? col.mix(C.surface, C.accent, 0.14) : col.rgba(C.surface, 0.85); g.fill();
    g.setLineDash([22, 14]); g.lineWidth = 10; g.strokeStyle = next ? C.accent : col.mix(C.surface, C.ink, 0.25); g.stroke(); g.setLineDash([]);
    g.fillStyle = C.ink; g.beginPath(); g.arc(W / 2, 34, 30, 0, 7); g.fill();
    g.fillStyle = C.surface; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 38px " + HEAD;
    g.fillText(U.ar(s.k + 1), W / 2, 36);
    s.tex.needsUpdate = true;
  }
  function makeSlots(nS) {
    var f = frame(), half = 3.05 * f.th * f.a, sp = Math.min(0.62, (half * 2 * 0.9) / nS), size = sp * 0.86;
    for (var k = 0; k < nS; k++) {
      var s = { k: k, cv: canvas(256, 256) };
      s.tex = tex(s.cv);
      s.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), flatMat({ map: s.tex, transparent: true, depthWrite: false, side: T.DoubleSide }));
      s.mesh.scale.setScalar(size);
      s.mesh.position.set(((nS - 1) / 2 - k) * sp, 0.1 + size / 2, SLOT_Z);
      s.mesh.rotation.x = PITCH * DEG;
      s.size = size;
      drawSlot(s);
      sceneEl.object3D.add(s.mesh);
      slots.push(s);
    }
  }
  function layoutSlots() {
    if (!slots.length) return;
    var f = frame(), nS = slots.length, half = 3.05 * f.th * f.a, sp = Math.min(0.62, (half * 2 * 0.9) / nS), size = sp * 0.86;
    slots.forEach(function (s, k) {
      s.mesh.scale.setScalar(size); s.size = size;
      s.mesh.position.set(((nS - 1) / 2 - k) * sp, 0.1 + size / 2, SLOT_Z);
    });
  }

  function layout() {
    if (G.mode !== "3d") return;
    layoutTargets(); layoutSlots(); layoutCards();
  }

  /* ---------- HUD (same as the flat game) ---------- */
  function say(msg, cls) { var s = $("l-say"); s.textContent = msg; s.className = "say" + (cls ? " " + cls : ""); }
  function growth() {
    var frac = Math.min(1, (G.lv + (G.need ? G.done / G.need : 0)) / total);
    var c = 2 * Math.PI * 44, arc = $("g-arc");
    arc.style.strokeDasharray = c; arc.style.strokeDashoffset = c * (1 - frac);
    var s = 0.55 + 0.6 * frac, e = $("g-emoji");
    e.style.transform = "scale(" + s + ")"; e.parentNode.style.setProperty("--s", s);
    var g = e.parentNode; g.classList.remove("bump"); void g.offsetWidth; g.classList.add("bump");
  }
  function hud() {
    $("h-level").textContent = G.lv < total ? "المرحلة " + U.ar(G.lv + 1) + " من " + U.ar(total) : "أكملت المراحل كلها";
    $("h-stars").textContent = U.ar(G.stars.reduce(function (a, b) { return a + (b || 0); }, 0));
    var dots = $("h-dots"); dots.innerHTML = "";
    for (var k = 0; k < total; k++) dots.appendChild(U.el("li", k < G.lv ? "done" : k === G.lv ? "now" : ""));
  }
  /* keyboard and screen-reader buttons: hidden until one of them gets focus */
  function keys() {
    var had = keysBox.contains(document.activeElement);
    keysBox.innerHTML = "";
    var L = LV[G.lv];
    cards.forEach(function (c) {
      if (c.state !== "pool") return;
      var b = U.el("button", "", "بطاقة: " + c.item.label); b.type = "button";
      if (L.type === "sort") b.setAttribute("aria-pressed", c === G.sel ? "true" : "false");
      b.addEventListener("click", function () { tapCard(c); });
      keysBox.appendChild(b);
    });
    if (L.type === "sort") targets.forEach(function (t) {
      var b = U.el("button", "", "ضعها عند: " + (t.named ? t.label : "البطل الذي جسمه " + HERO[t.id].shape)); b.type = "button";
      b.addEventListener("click", function () { tapTarget(t); });
      keysBox.appendChild(b);
    });
    if (had && keysBox.firstChild) keysBox.firstChild.focus();
  }

  /* ---------- a level ---------- */
  function clearLevel() {
    tweens.length = 0;
    cards.forEach(function (c) { if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.tex.dispose(); });
    targets.forEach(function (t) { sceneEl.object3D.remove(t.group); t.el.remove(); });
    slots.forEach(function (s) { sceneEl.object3D.remove(s.mesh); s.tex.dispose(); });
    cards = []; targets = []; slots = []; picks = [];
    G.sel = null;
  }
  function begin(k) {
    clearLevel();
    G.lv = k; G.miss = 0; G.done = 0; G.busy = false;
    var L = LV[k], nameLevel = isNameLevel(L);
    level = L;
    $("l-kind").textContent = L.kind || KIND[L.type] || "";
    $("l-prompt").textContent = L.prompt;
    var lvl = $("level"); lvl.style.animation = "none"; void lvl.offsetWidth; lvl.style.animation = "";
    say(L.type === "sort" ? (nameLevel ? "اضغط على شارة، ثم على اسمها." : "اضغط على بطاقة، ثم على البطل الذي يشبهها.")
      : L.type === "order" ? "اضغط على البطاقات بالترتيب." : "اضغط على البطاقات المناسبة.");
    heroesOf(L).forEach(function (id, i) { targets.push(makeTarget(id, i, L, nameLevel)); });
    if (L.type === "choose") { G.need = L.items.filter(function (x) { return x.ok; }).length; targets[0].cap = G.need; }
    else if (L.type === "sort") {
      G.need = L.items.length;
      targets.forEach(function (t, i) { t.cap = L.items.filter(function (x) { return x.bin === i; }).length; });
    } else { G.need = L.items.length; makeSlots(L.items.length); }
    var order = U.shuffle(L.items.map(function (it, i) { return { it: it, i: i }; }));
    if (L.type === "order" && order.length > 1 && order.every(function (o, j) { return o.i === j; })) order.reverse();
    order.forEach(function (o) { cards.push(makeCard(o.it, o.i)); });
    readyRings(false);
    if (cloud && !cloud.visible) cloudBack();
    hud(); growth(); keys();
    size(); layout();
    // cards come in from below
    cards.forEach(function (c, j) {
      var y1 = c.base.y; c.mesh.position.y = y1 - 0.5; c.mesh.scale.setScalar(0.001);
      c.state = "enter";
      tw(420 + j * 70, function (p) { var e = easeBack(p); c.mesh.position.y = y1 - 0.5 * (1 - e); c.mesh.scale.setScalar(Math.max(0.001, c.s * e)); },
        function () { c.state = "pool"; c.mesh.position.y = c.base.y; c.mesh.scale.setScalar(c.s); });
    });
  }

  function select(c) {
    var prev = G.sel;
    G.sel = c && c !== prev ? c : null;
    if (prev) { look(prev, ""); lift(prev, false); }
    if (G.sel) { look(G.sel, "sel"); lift(G.sel, true); }
    readyRings(!!G.sel); keys();
  }
  function lift(c, up) {
    var y0 = c.mesh.position.y, z0 = c.mesh.position.z, s0 = c.mesh.scale.x;
    var y1 = c.base.y + (up ? 0.05 : 0), z1 = c.base.z + (up ? 0.12 : 0), s1 = c.s * (up ? 1.08 : 1);
    tw(200, function (p) { var e = easeOut(p); c.mesh.position.y = y0 + (y1 - y0) * e; c.mesh.position.z = z0 + (z1 - z0) * e; c.mesh.scale.setScalar(s0 + (s1 - s0) * e); });
  }
  function nope(c, msg) {
    G.miss += 1; U.sfx.wrong(); say(msg, "bad");
    look(c, "bad", 650); shake(c.mesh);
  }
  /* where the k-th card of a hero lands: a row in front of its feet */
  function gotSpot(t) {
    var cap = Math.max(1, t.cap), i = t.count, gap = Math.min(0.32, (t.sp || 1) / t.hs / cap);
    return new T.Vector3(((cap - 1) / 2 - i) * gap, 0.2, 0.62);
  }
  function collect(c, t, msg) {
    var spot = gotSpot(t); t.count += 1;
    if (G.sel === c) { G.sel = null; readyRings(false); }
    look(c, "ok"); U.sfx.right(); say(msg, "good");
    G.done += 1; growth(); keys();
    var finished = G.done >= G.need;
    if (finished) G.busy = true;
    if (t.hidden) showHero(t); else celebrateSmall(t);
    fly(c, t.got, spot, 0.28 * (t.hs || 1), function () {
      if (finished) setTimeout(levelDone, 250);
    });
  }
  function celebrateSmall(t) {
    tw(380, function (p) { t.jump.position.y = Math.sin(Math.PI * p) * 0.16; }, function () { t.jump.position.y = 0; });
  }

  function tapCard(c) {
    if (G.busy || c.state !== "pool") return;
    var L = LV[G.lv];
    if (L.type === "choose") {
      if (c.item.ok) collect(c, targets[0], "نعم! «" + c.item.label + "» صحيح.");
      else nope(c, "«" + c.item.label + "» ليس منها. جرّب غيره.");
    } else if (L.type === "sort") {
      select(c);
      if (G.sel) say(isNameLevel(L) ? "الآن اضغط على اسمها." : "الآن اضغط على البطل المناسب.");
    } else if (L.type === "order") {
      if (c.i === G.done) {
        var s = slots[G.done];
        look(c, "ok"); U.sfx.right(); G.done += 1; growth(); keys();
        say(G.done < G.need ? "صحيح! ماذا يأتي بعده؟" : "رتّبتها كلها!", "good");
        slots.forEach(drawSlot);
        var fin = G.done >= G.need; if (fin) G.busy = true;
        fly(c, s.mesh, new T.Vector3(0, -0.04, 0.02), s.size * 0.8, function () {
          c.mesh.scale.setScalar(0.8); c.mesh.position.set(0, -0.04, 0.02); c.mesh.rotation.set(0, 0, 0);
          if (fin) setTimeout(levelDone, 250);
        });
      } else nope(c, G.done === 0 ? "ليس هذا أولًا. ما الذي يأتي في البداية؟" : "ليس بعدُ. ما الذي يأتي الآن؟");
    }
  }
  function tapTarget(t) {
    var L = LV[G.lv];
    if (G.busy || L.type !== "sort") return;
    var c = G.sel;
    if (!c) { say(isNameLevel(L) ? "اختر شارة أولًا، ثم اضغط على اسمها." : "اختر بطاقة أولًا، ثم اضغط على البطل.", "bad"); return; }
    if (c.item.bin === t.k) {
      collect(c, t, isNameLevel(L) ? "أحسنت! هذه الشارة اسمها «" + L.bins[t.k] + "»." : "أحسنت! «" + c.item.label + "» عند «" + L.bins[t.k] + "».");
    } else {
      var cc = c; select(null); nod(t);
      nope(cc, isNameLevel(L) ? "ليس هذا اسمها. انظر إلى شكلها جيدًا." : "«" + cc.item.label + "» لا يشبه هذا البطل. جرّب بطلًا آخر.");
    }
  }

  function levelDone() {
    var L = LV[G.lv];
    var st = G.miss === 0 ? 3 : G.miss <= 2 ? 2 : 1;
    G.stars[G.lv] = st; G.busy = true;
    if (L.type === "choose") cards.forEach(function (c) { if (c.state === "pool") { c.state = "spent"; c.mesh.material.opacity = 0.35; } });
    hud(); U.sfx.win();
    targets.forEach(function (t, i) {
      if (!t.named) { t.named = true; t.el.classList.add("flip"); nameText(t); }
      celebrate(t, i * 160);
    });
    cloudAway();
    var last = G.lv === total - 1;
    if (st === 3 || last) U.confetti(last ? 3200 : 1600);
    setTimeout(last ? finish : dialog, U.reduced() ? 400 : 1500);
  }
  function dialog() {
    var L = LV[G.lv], st = G.stars[G.lv];
    var ov = U.el("div", "overlay"), dlg = U.el("div", "dialog");
    dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "lv-done");
    var h = U.el("h2", "", "أنهيت المرحلة " + U.ar(G.lv + 1) + "!"); h.id = "lv-done";
    var stars = U.el("div", "stars"); stars.setAttribute("aria-label", st + " نجوم من 3");
    for (var k = 0; k < 3; k++) stars.appendChild(U.el("span", k < st ? "on" : "", "⭐"));
    var btn = U.el("button", "btn block", "المرحلة التالية ←"); btn.type = "button";
    dlg.appendChild(stars); dlg.appendChild(h); dlg.appendChild(U.el("p", "", L.win || "أحسنت!")); dlg.appendChild(btn);
    ov.appendChild(dlg); document.body.appendChild(ov);
    btn.focus();
    btn.addEventListener("click", function () { ov.remove(); begin(G.lv + 1); });
  }
  function finish() {
    var sum = G.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    G.lv = total; G.done = 1; G.need = 1; hud(); growth();
    var ov = U.el("div", "overlay"), dlg = U.el("div", "dialog");
    dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "end-t");
    var big = U.el("span", "emoji end-emoji", ID.emoji || "⭐"); big.setAttribute("aria-hidden", "true");
    var h = U.el("h2", "", "أكملت «" + A.title + "»!"); h.id = "end-t";
    var row = U.el("div", "row");
    var back = U.el("button", "btn block", "ارجع إلى الكتاب"); back.type = "button";
    var again = U.el("button", "btn block ghost", "العب مرة أخرى"); again.type = "button";
    row.appendChild(back); row.appendChild(again);
    dlg.appendChild(big); dlg.appendChild(h);
    dlg.appendChild(U.el("p", "", LV[total - 1].win || ""));
    dlg.appendChild(U.el("p", "total", "⭐ " + U.ar(sum) + " من " + U.ar(total * 3)));
    dlg.appendChild(row);
    ov.appendChild(dlg); document.body.appendChild(ov);
    back.focus();
    back.addEventListener("click", function () { U.backToBook(P.page); });
    again.addEventListener("click", function () { ov.remove(); G.stars = []; begin(0); window.scrollTo(0, 0); });
    Array.prototype.forEach.call($("h-dots").children, function (d) { d.className = "done"; });
  }

  // for testing in the browser console (like window.GAME in game.js)
  window.GAME3D = {
    state: G, cards: function () { return cards; }, targets: function () { return targets; },
    tapCard: function (k) { tapCard(cards[k]); }, tapTarget: function (k) { tapTarget(targets[k]); },
    screenOf: function (k) { var c = cards[k]; return c ? (function () { var cv = sceneEl.canvas.getBoundingClientRect(), p = toScreen(c.mesh, 0); return { x: cv.left + p.x, y: cv.top + p.y }; })() : null; }
  };
})();
