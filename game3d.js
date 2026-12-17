/* game3d.js : the game of a path as a 3D adventure (A-Frame / three.js).
   Story (story.js, chapter 1): a short film in the 3D world: the training ground is bright, then the cloud of forgetting
   comes, drains the colour of every place and steals the names on their signs. The pupil walks Captain Circle to the
   glowing place (tap the ground, the arrows, or «امشِ تلقائيًا»); each place (one per level) has a sign and a landmark made
   of plane shapes (a wheel of circles, a harbour of sails, a tower of squares, a gate of names). On arrival the place's
   hero says what to learn, then the level starts; a level done gives the place its colour and its sign back. Each station is one level; when it is done the heroes jump
   (animations from the GLB: idle, wave, jump), stars burst, and the cloud flees to the next station.
   After the last station the cloud bursts and the camera rises to show every restored hero.
   Look: a cartoon world — thick plane-shape pieces with cel shading and ink outlines, real sun shadows, vivid colours,
   far hills and a far town, birds, balloons, ripples; a grey place is frozen and misty, and its colour comes back as a wave.
   A slow device drops the shadows and outlines by itself (?fx=low forces it).
   Default look = animated film (soft clay pieces with rounded edges, filmic light, rolling hills, bushes, white clouds,
   floating light motes, vignette); ?look=toon gives the cel-shaded look with ink outlines.
   Cinematic layer: a lens (depth of field that follows the subject, soft bloom, colour grade; ?lens=off), cinema bars,
   a title card, a crane shot from the sky to open the story, and a hero shot when the colours come back.
   At each station the heroes stand on a round training ground; the pupil taps floating cards:
     choose  tap the right cards: they fly to the hero; a wrong card shakes
     sort    tap a card, then tap the hero (or the name) it belongs to
     order   tap the cards in order: each one flies onto the next numbered stand
   Names above the heroes are HTML (Arabic stays sharp at any size) and are buttons in sort levels.
   game.js (the 2D drag game) stays as the fallback: no WebGL, the library does not load, or ?flat=1.
   Game mode (default; ?page=1 keeps the old page layout): a title screen like a video game («العب»), then the world fills
   the whole screen (full screen where the browser allows it) with the HUD floating over it, an on-screen joystick (push it to
   the edge to run; keyboard: arrows / WASD, Shift to run), footsteps, a music loop and the sounds of each place (wind, birds,
   water at the harbour; a grey, frozen place is silent until its colour comes back). All sound is made in the browser (no
   files, no downloads) and follows the mute button; the music is softer while a hero speaks.
   Look "real" (default): the Blender-made sky and far world (img/yard360.jpg) light the pieces, like the path-2 classroom.
   Copied into site/ by tools/site_post.py (project-local; the skill's templates are not changed). */
(function () {
  "use strict";
  var U = window.UI;
  if (!U) return;
  /* the shared «فلم ستوديو» kit (film.js, loaded before this file): one sound per meaning, the music level under voice, easing.
     (FILM further down is this file's own look flag, so the kit is KIT here.) */
  var KIT = window.FILM || null;
  function sfx(k, a, b) { try { if (U.sfx && U.sfx[k]) U.sfx[k](a, b); } catch (e) { /* silent */ } }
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
  var STEP = 14, XS = [0, 3.2, -3.0, 2.6, -2.4, 3.0, -2.8, 2.2];   // stations: STEP apart, swinging left and right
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
  var GAME = go3d && U.param("page") !== "1";
  var TOUCH = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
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
      [GAME ? "امشِ بكابتن دائرة إلى المكان المضيء بعصا التحكم (اسحبها إلى آخرها لتركض)، أو اضغط على الأرض، أو استعمل الأسهم."
        : "امشِ بكابتن دائرة في ساحة التدريب إلى المكان المضيء: اضغط على الأرض، أو استعمل الأسهم.",
        "في كل مكان اضغط على البطاقة لتختارها. في «صنّف» و«صِل»: اضغط على البطاقة، ثم على البطل أو الاسم.",
        "أعد الأسماء إلى الأبطال، واطرد غيمة النسيان!"]
        .forEach(function (t) { how.appendChild(U.el("li", "", t)); });
    }
    var flatBtn = U.el("button", "btn block ghost g3-flatlink", "العب بالبطاقات المسطّحة");
    flatBtn.type = "button";
    flatBtn.addEventListener("click", function () { go3d = false; $("go").click(); });
    $("go").parentNode.insertBefore(flatBtn, $("go").nextSibling);
    if (GAME) titleScreen();
  }
  /* the title screen of the game: the team, the game's name, «العب»; «كيف ألعب؟» opens the steps */
  function titleScreen() {
    document.body.classList.add("g3-ts");
    var intro = $("intro"), hero = intro.querySelector(".hero");
    var team = document.createElement("img"); team.className = "g3-ts-team"; team.alt = ""; team.src = "img/heroes/team.webp";
    team.onerror = function () { team.remove(); };
    hero.insertBefore(team, hero.firstChild);
    var brand = U.el("p", "g3-ts-brand", ID.book_title || "أبطال الأشكال الخارقون"); hero.insertBefore(brand, team.nextSibling);
    var go = $("go"); go.innerHTML = '<span class="g3-ts-play" aria-hidden="true">▶</span> العب';
    var howBtn = U.el("button", "btn block ghost g3-ts-howbtn", "كيف ألعب؟"); howBtn.type = "button";
    howBtn.setAttribute("aria-expanded", "false"); howBtn.setAttribute("aria-controls", "i-how");
    howBtn.addEventListener("click", function () {
      var open = !document.body.classList.contains("g3-ts-how");
      document.body.classList.toggle("g3-ts-how", open); howBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    go.parentNode.insertBefore(howBtn, go.nextSibling);
    go.parentNode.insertBefore($("i-how"), howBtn.nextSibling);   // the steps open under «كيف ألعب؟»
  }
  function fullOn() {
    var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
    try { var r = f.call(d, { navigationUI: "hide" }); if (r && r.catch) r.catch(function () { /* not allowed here: the fixed layout still fills the window */ }); } catch (e) { /* ignore */ }
  }
  function fullToggle() {
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    else fullOn();
  }
  window.addEventListener("click", function (e) {
    if (!go3d) return;
    var g = e.target && e.target.closest && e.target.closest("#go");
    if (!g) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (GAME) { fullOn(); GS.unlock(); }
    start();
  }, true);

  var G = { lv: 0, stars: [], miss: 0, done: 0, need: 1, sel: null, busy: true, mode: null, wait: -2 };
  var T = null, sceneEl = null, camEl = null, stage = null, keysBox = null;
  var tweens = [], picks = [], cards = [], targets = [], slots = [], level = null, cloud = null, decor = [], models = {};
  var anims = {}, mixers = [], ST = [], allHeroes = [], stPicks = [], sky = null, guide = null, goBtn = null, starTex = null, lastNow = 0;
  var RAY = null, V = null;

  function start() {
    var flatLink = document.querySelector(".g3-flatlink"); if (flatLink) flatLink.hidden = true;
    $("intro").hidden = true; $("play").hidden = false;
    document.body.classList.add("g3");
    if (GAME) { document.body.classList.remove("g3-ts", "g3-ts-how"); document.body.classList.add("g3-game"); }
    stage = U.el("div", "g3-stage"); stage.id = "g3-stage";
    $("play").appendChild(stage);
    if (GAME) gameChrome();
    keysBox = U.el("div", "g3-keys"); keysBox.id = "g3-keys";
    keysBox.setAttribute("role", "group"); keysBox.setAttribute("aria-label", "أزرار اللعب");
    $("level").appendChild(keysBox);
    $("l-kind").textContent = KIND[LV[0].type] || ""; $("l-prompt").textContent = LV[0].prompt;
    say("نجهّز ساحة التدريب…");
    size();
    var timeout = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, 20000); });
    Promise.race([ready, timeout]).then(build).then(function () { G.mode = "3d"; loadDone(); intro(); }).catch(fail);
  }
  /* game mode: a loading card over the stage, and the full-screen button beside the sound button */
  var loadBox = null;
  function gameChrome() {
    document.body.classList.add("g3-loading");
    loadBox = U.el("div", "g3-load");
    loadBox.innerHTML = '<img alt="" src="img/heroes/team.webp"><p class="g3-load-t">نجهّز ساحة التدريب…</p><div class="g3-load-bar"><i></i></div>';
    stage.appendChild(loadBox);
    var top = document.querySelector(".top"), mute = $("mute");
    if (top && mute && (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
      var fb = U.el("button", "icon-btn g3-fs"); fb.type = "button"; fb.setAttribute("aria-label", "ملء الشاشة");
      fb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
      fb.addEventListener("click", fullToggle);
      mute.parentNode.insertBefore(fb, mute.nextSibling);
    }
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(function () { size(); if (G.mode === "3d") layout(); }, 80); }); });
  }
  function loadDone() {
    document.body.classList.remove("g3-loading"); setFov(baseFov());
    if (!loadBox) return;
    var b = loadBox; loadBox = null; b.classList.add("out");
    setTimeout(function () { b.remove(); }, 600);
  }
  function fail(err) {
    if (window.console) console.warn("game3d: flat game instead", err);
    go3d = false; G.mode = "flat";
    document.body.classList.remove("g3-game", "g3-loading"); loadBox = null; GS.stop();
    if (sceneEl && sceneEl.parentNode) try { sceneEl.parentNode.removeChild(sceneEl); } catch (e) { /* ignore */ }
    if (stage) stage.remove(); if (keysBox) keysBox.remove();
    document.body.classList.remove("g3");
    $("intro").hidden = false; $("play").hidden = true; say("");
    $("go").click();
  }
  function size() {
    if (!stage) return;
    if (GAME) { stage.style.height = ""; if (sceneEl && sceneEl.hasLoaded && sceneEl.resize) { sceneEl.resize(); setFov(baseFov()); } return; }   // fixed, fills the window (CSS)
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
    sceneEl.setAttribute("fog", "type: linear; color: " + (REAL ? REAL_FOG : C.bg) + "; near: " + (REAL ? 48 : FILM ? 30 : 20) + "; far: " + (REAL ? 150 : FILM ? 115 : 78));
    sceneEl.setAttribute("g3-loop", "");
    var hemi = document.createElement("a-entity");
    hemi.setAttribute("light", REAL ? "type: hemisphere; color: #DCEBFF; groundColor: #8FB77A; intensity: 0.22"
      : FILM ? "type: hemisphere; color: #DCEBFF; groundColor: #9CC98A; intensity: 0.78"
      : "type: hemisphere; color: #ffffff; groundColor: " + col.mix(C.bg, C.ink, 0.2) + "; intensity: 0.62");   // legacy lights in A-Frame 1.6: a cartoon cap gets ~1.0 of its colour
    sceneEl.appendChild(hemi);
    camEl = document.createElement("a-entity");
    camEl.setAttribute("camera", "fov: " + FOV + "; near: 0.05; far: 160");
    camEl.setAttribute("position", "0 " + EYE + " 0");
    camEl.setAttribute("rotation", PITCH + " 0 0");
    sceneEl.appendChild(camEl);
    camEl.object3D.rotation.order = "YXZ";           // turn (yaw) first, then tilt: a film camera
    stage.appendChild(sceneEl);
    if (FILM) {
      var vg = document.createElement("div"); vg.className = "g3-vignette"; vg.setAttribute("aria-hidden", "true");
      vg.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:1;border-radius:inherit;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 60%,rgba(30,41,59,.13) 100%)";   // a vignette stays ≤ 15 %
      stage.appendChild(vg);
    }
    ["t", "b"].forEach(function (k) { var b = document.createElement("div"); b.className = "g3-lb g3-lb-" + k; b.setAttribute("aria-hidden", "true"); stage.appendChild(b); });
    return new Promise(function (res) {
      if (sceneEl.hasLoaded) res(); else sceneEl.addEventListener("loaded", function () { res(); }, { once: true });
    }).then(function () {
      size(); world(); wireInput();
      return loadModels().then(loadTown);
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
  /* ---------- the cartoon look: thick toy pieces, cel shading, ink outlines, real shadows ---------- */
  var GRAD = null, GEO = {}, OUTM = null, SUN = null, SUNV = null, skyG = null, shadowFloor = null, birds = [], ripples = [], MIST = null;
  var FX = { low: U.param("fx") === "low", n: 0, t: 0, last: 0, done: false };
  var FILM = U.param("look") !== "toon", BLOB = null, clouds = [], motes = null;
  /* REAL (default; ?look=film gives the clay film look, ?look=toon the cel look): the same realistic world as the path-2 classroom —
     a sky, far hills, a town and soft clouds made in Blender (tools/blender/yard360.py → img/yard360.jpg) are the background
     and the light of every piece (image-based light), the grass is a natural green, and the air fades into that sky. */
  var REAL = FILM && U.param("look") !== "film", REAL_IMG = "img/yard360.jpg", REAL_FOG = "#B9CFB5";
  var LENS = { on: FILM && U.param("lens") !== "off", focus: 8, ready: false };   // the cinematic lens (post-processing)   // FILM: the animated-film look (soft clay, filmic light)
  /* world themes (?theme=spring|beach|candy|snow); all bright and light, the heroes keep their own colours */
  var THEMES = {
    spring: { sky: ["#38BDF8", "#7DD3FC", "#E0F2FE"], ground: "#5FD68A", tuft: ["#2DBE5F", "#1FA552"], dots: ["rgba(255,255,255,.7)"], hill: "#22C55E", shadow: 0x14532d },
    beach:  { sky: ["#0EA5E9", "#67E8F9", "#ECFEFF"], ground: "#FDE68A", tuft: ["#FBBF24", "#F59E0B"], dots: ["#FFFFFF", "#FDBA74", "#7DD3FC"], hill: "#06B6D4", shadow: 0x92400e },
    candy:  { sky: ["#C084FC", "#F0ABFC", "#FDF4FF"], ground: "#F9A8D4", tuft: ["#F472B6", "#EC4899"], dots: ["#FFFFFF", "#FACC15", "#22D3EE", "#A78BFA"], hill: "#A855F7", shadow: 0x831843 },
    snow:   { sky: ["#3B82F6", "#93C5FD", "#EFF6FF"], ground: "#F1F7FF", tuft: ["#BAE6FD", "#93C5FD"], dots: ["#FFFFFF", "#E0F2FE"], hill: "#60A5FA", shadow: 0x1e3a8a },
    real:   { sky: ["#4A86D8", "#8DB8EC", "#DCEAF8"], ground: "#6C9A46", tuft: ["#557F36", "#47702C"], dots: ["rgba(255,255,255,.35)"], hill: "#4F8F3A", shadow: 0x1a3d12 }
  };
  var TH = THEMES[U.param("theme")] || (REAL ? THEMES.real : null) || THEMES[A.world_theme] || THEMES.spring;
  function gradMap() {      // three tones of light, like a cartoon
    if (GRAD) return GRAD;
    GRAD = new T.DataTexture(new Uint8Array([160, 160, 160, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.generateMipmaps = false; GRAD.needsUpdate = true;
    return GRAD;
  }
  function toon(color) { return new T.MeshToonMaterial({ color: color, gradientMap: gradMap() }); }
  function clay(color) { return FILM ? new T.MeshStandardMaterial({ color: color, roughness: 0.58, metalness: 0 }) : toon(color); }
  function smoothGeo(g) {               // weld the vertices so a rounded bevel is shaded softly, like clay
    var pos = g.attributes.position, map = {}, verts = [], idx = [];
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4), j = map[k];
      if (j === undefined) { j = map[k] = verts.length / 3; verts.push(x, y, z); }
      idx.push(j);
    }
    var out = new T.BufferGeometry();
    out.setAttribute("position", new T.Float32BufferAttribute(verts, 3)); out.setIndex(idx);
    out.computeVertexNormals(); out.computeBoundingBox(); g.dispose();
    return out;
  }
  function toonify(obj) {   // the heroes and the cloud get the same cartoon light, and cast shadows
    obj.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = true;
      var m = o.material;
      if (FILM || !m || Array.isArray(m) || m.isMeshToonMaterial || m.isMeshBasicMaterial) return;
      o.material = new T.MeshToonMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, gradientMap: gradMap(),
        transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest || 0, vertexColors: !!m.vertexColors });
    });
  }
  function shapeOf(kind, w, h) {
    var s = new T.Shape(), a = w / 2, b = (h || w) / 2, i;
    if (kind === "circle") s.absarc(0, 0, a, 0, Math.PI * 2, false);
    else if (kind === "ring") { s.absarc(0, 0, a, 0, Math.PI * 2, false); var hole = new T.Path(); hole.absarc(0, 0, b, 0, Math.PI * 2, true); s.holes.push(hole); }
    else if (kind === "semi") { s.moveTo(a, 0); s.absarc(0, 0, a, 0, Math.PI, false); s.closePath(); }
    else if (kind === "tri") { s.moveTo(0, b); s.lineTo(-a, -b); s.lineTo(a, -b); s.closePath(); }
    else if (kind === "hex") { for (i = 0; i < 6; i++) { var t = Math.PI / 6 + i * Math.PI / 3; if (i) s.lineTo(a * Math.cos(t), a * Math.sin(t)); else s.moveTo(a * Math.cos(t), a * Math.sin(t)); } s.closePath(); }
    else { s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); }
    return s;
  }
  function slabGeo(kind, w, h, d) {     // a plane shape with thickness and soft edges, centred on z
    var key = kind + "|" + w + "|" + h + "|" + d;
    if (GEO[key]) return GEO[key];
    var round = kind === "circle" || kind === "ring", mn = Math.min(w, h || w);
    var bev = FILM ? Math.min(d * 0.42, mn * 0.14) : Math.min(d * 0.3, mn * 0.06);
    var g = new T.ExtrudeGeometry(shapeOf(kind, w, h), { depth: Math.max(0.002, d - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * (FILM ? 0.9 : 0.8),
      bevelSegments: FILM ? 4 : 2, curveSegments: round ? 40 : 2 });
    g.translate(0, 0, -Math.max(0.002, d - 2 * bev) / 2);
    if (FILM) g = smoothGeo(g); else g.computeBoundingBox();
    return (GEO[key] = g);
  }
  function inkLine(m, t) {              // the dark cartoon outline (a slightly bigger copy, seen from the back)
    if (FILM) return null;               // films have no ink lines: light and shadow do the work
    if (!OUTM) { OUTM = new T.MeshBasicMaterial({ color: "#1E293B", side: T.BackSide }); OUTM.toneMapped = false; OUTM.visible = !FX.low; }
    var bb = m.geometry.boundingBox, sz = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3());
    t = t || 0.04;
    var o = new T.Mesh(m.geometry, OUTM);
    o.scale.set(1 + 2 * t / Math.max(sz.x, 0.02), 1 + 2 * t / Math.max(sz.y, 0.02), 1 + 2 * t / Math.max(sz.z, 0.02));
    o.position.set(c.x * (1 - o.scale.x), c.y * (1 - o.scale.y), c.z * (1 - o.scale.z));
    o.userData.keep = true; o.raycast = function () {};
    m.add(o); return o;
  }
  function slab(kind, w, h, color, d, x, y, z, line) {
    var m = new T.Mesh(slabGeo(kind, w, h, d || 0.2), clay(color));
    m.position.set(x || 0, y || 0, z || 0); m.castShadow = true;
    if (line !== false) inkLine(m);
    return m;
  }
  var HEADS = [["circle", 1.24, 1.24], ["tri", 1.3, 1.15], ["sq", 1.05, 1.05], ["hex", 1.24, 1.24], ["rect", 1.4, 0.8]];
  function shapeHead(hk, color, x, y, d) { var h = HEADS[hk]; return slab(h[0], h[1], h[2], color, d, x, y, 0); }
  function lowFx() { FX.low = true; LENS.on = false; if (SUN) SUN.castShadow = false; if (KEYL) { KEYL.parent.remove(KEYL.target); KEYL.parent.remove(KEYL); KEYL = null; }   // shaders rebuild here anyway; the key keeps its glow, halo and soft vignette
    if (shadowFloor) shadowFloor.visible = false; if (OUTM) OUTM.visible = false; }

  /* a small seeded random, so the HQ looks the same every time */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var HC = ["#F87171", "#34D399", "#A78BFA", "#FB923C", "#22D3EE", "#FACC15", "#F472B6"];
  function stationBase(k) { return new T.Vector3(k < 0 ? 0 : XS[k % XS.length], 0, -k * STEP); }
  function padCentre(k) { return stationBase(k).add(new T.Vector3(0, 0, HERO_Z + 0.5)); }
  function stationName(k) {
    var L = LV[k];
    if (L.place) return L.place;
    if (isNameLevel(L)) return "بوابة الأسماء";
    var hs = heroesOf(L).map(function (h) { return HERO[h].name; });
    return "محطة " + hs.join(" و");
  }
  function world() {
    var root = sceneEl.object3D, rd = sceneEl.renderer, i;
    if (rd && !FX.low) { rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; }
    lensInit(rd);
    if (rd && FILM) { rd.toneMapping = T.NeutralToneMapping || T.ACESFilmicToneMapping; rd.toneMappingExposure = T.NeutralToneMapping ? 1.0 : 1.22; }   // neutral: soft highlights, colours stay vivid
    // the sun: soft shadows under every piece; it follows the camera
    SUN = new T.DirectionalLight(FILM ? 0xFFF0D6 : 0xffffff, REAL ? 1.5 : FILM ? 0.95 : 0.6); SUNV = new T.Vector3();
    SUN.castShadow = !FX.low;
    var big = Math.min(window.innerWidth, window.innerHeight) > 700;
    SUN.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024);
    var scam = SUN.shadow.camera; scam.left = -17; scam.right = 17; scam.top = 17; scam.bottom = -17; scam.near = 0.5; scam.far = 70; scam.updateProjectionMatrix();
    SUN.shadow.bias = -0.0006; SUN.shadow.normalBias = 0.03; SUN.shadow.radius = FILM ? 6 : 4;
    root.add(SUN); root.add(SUN.target);
    // the key light of a learn line: a soft daylight spot from beside the camera (made now, dark, so no shader is rebuilt later)
    if (!FX.low) { KEYL = new T.SpotLight(0xFFF7EA, 0, 0, 0.4, 0.65, 0); KEYL.castShadow = false;
    root.add(KEYL); root.add(KEYL.target); }
    // sky: a bright blue at the top, the page colour at the horizon; it follows the camera
    skyG = new T.Group(); root.add(skyG);
    var sc = canvas(8, 256), sg = sc.getContext("2d"), gr = sg.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, TH.sky[0]); gr.addColorStop(0.3, TH.sky[1]); gr.addColorStop(0.44, TH.sky[2]);
    gr.addColorStop(0.5, C.bg); gr.addColorStop(1, C.bg);
    sg.fillStyle = gr; sg.fillRect(0, 0, 8, 256);
    sky = new T.Mesh(new T.SphereGeometry(120, 32, 16), flatMat({ map: tex(sc), side: T.BackSide, fog: false, depthWrite: false }));
    sky.renderOrder = -2; skyG.add(sky);
    if (REAL) realSky(root, sky);
    else { sunDisc(skyG); if (FILM) skyClouds(skyG); }
    var mid = -(total - 1) * STEP / 2;
    // bright cartoon grass with little tufts
    var gc = canvas(256, 256), gg = gc.getContext("2d");
    gg.fillStyle = FILM ? "#FFFFFF" : TH.ground; gg.fillRect(0, 0, 256, 256);
    gg.lineWidth = 3; gg.lineCap = "round"; gg.lineJoin = "round";
    if (REAL) { gg.lineWidth = 1.6; }
    for (i = 0; i < (REAL ? 520 : 42); i++) {
      var gx = 10 + rnd() * 236, gy = 12 + rnd() * 232;
      if (REAL) { gg.strokeStyle = ["#D4E2C4", "#E6EEDB", "#C3D6AF", "#F2F6EC", "#DCD8C0"][i % 5]; var gh = 4 + rnd() * 7, gl = (rnd() - 0.5) * 4;
        gg.beginPath(); gg.moveTo(gx, gy); gg.quadraticCurveTo(gx + gl * 0.3, gy - gh * 0.6, gx + gl, gy - gh); gg.stroke(); continue; }
      gg.strokeStyle = FILM ? (i % 3 ? "#E4EEDC" : "#D2E2C8") : i % 3 ? TH.tuft[0] : TH.tuft[1];
      gg.beginPath(); gg.moveTo(gx - 5, gy - 7); gg.lineTo(gx, gy); gg.lineTo(gx + 5, gy - 9); gg.stroke();
    }
    for (i = 0; i < 12; i++) { gg.fillStyle = FILM ? "#FFFFFF" : TH.dots[i % TH.dots.length]; gg.beginPath(); gg.arc(8 + rnd() * 240, 8 + rnd() * 240, 2 + rnd() * 2.5, 0, 7); gg.fill(); }
    var gt = tex(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(64, 64);
    if (FILM) { gt.repeat.set(90, 90); root.add(terrain(gt, mid)); }
    else {
    var ground = new T.Mesh(new T.CircleGeometry(110, 72), flatMat({ map: gt }));
    ground.rotation.x = -Math.PI / 2; ground.position.z = mid; root.add(ground);
    shadowFloor = new T.Mesh(new T.CircleGeometry(110, 72), new T.ShadowMaterial({ color: TH.shadow, opacity: 0.26, depthWrite: false }));
    shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.set(0, 0.03, mid); shadowFloor.receiveShadow = true;
    shadowFloor.visible = !FX.low; root.add(shadowFloor);
    }
    if (!REAL) horizon(root, mid);
    // the training ground texture: a white disc with a honey rim and a dashed blue ring
    var pc = canvas(1024, 1024), pg = pc.getContext("2d");
    pg.fillStyle = C.surface; pg.beginPath(); pg.arc(512, 512, 512, 0, 7); pg.fill();
    pg.lineWidth = 46; pg.strokeStyle = C.accent2; pg.beginPath(); pg.arc(512, 512, 488, 0, 7); pg.stroke();
    pg.lineWidth = 12; pg.strokeStyle = col.mix(C.surface, C.accent, 0.35); pg.setLineDash([36, 26]);
    pg.beginPath(); pg.arc(512, 512, 395, 0, 7); pg.stroke(); pg.setLineDash([]);
    pg.fillStyle = col.mix(C.surface, C.accent, 0.06); pg.beginPath(); pg.arc(512, 512, 250, 0, 7); pg.fill();
    var padTex = tex(pc), padGeo = new T.CircleGeometry(3.4, 96);
    // star texture for the bursts
    var stc = canvas(64, 64), stg = stc.getContext("2d");
    stg.fillStyle = "#ffffff"; stg.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? 12 : 30, a = -Math.PI / 2 + i * Math.PI / 5; stg.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); }
    stg.closePath(); stg.fill();
    starTex = tex(stc);
    // the entrance: a little start pad
    var start = new T.Mesh(new T.CircleGeometry(1.6, 48), FILM ? clay(col.mix(C.surface, C.accent2, 0.25)) : flatMat({ color: col.mix(C.surface, C.accent2, 0.25) }));
    start.receiveShadow = true;
    start.rotation.x = -Math.PI / 2; start.position.set(0, 0.004, STEP - 2.2); root.add(start);
    var stoneGeo = [slabGeo("hex", 0.84, 0.84, 0.1), slabGeo("circle", 0.8, 0.8, 0.1), slabGeo("tri", 0.9, 0.8, 0.1), slabGeo("sq", 0.66, 0.66, 0.1)];
    var stoneMat = HC.map(function (c) { return clay(col.mix(c, "#ffffff", 0.12)); });
    var STEM = "#A0673A";
    var n = 0;
    for (var k = 0; k < total; k++) {
      var b = stationBase(k), pc0 = k ? padCentre(k - 1) : new T.Vector3(0, 0, STEP - 2.2), pc1 = padCentre(k);
      var colr = HERO[heroesOf(LV[k])[0]].color;
      var st = { k: k, b: b, color: colr, name: stationName(k), grp: new T.Group() };
      root.add(st.grp);
      var pad = new T.Mesh(padGeo, FILM ? new T.MeshStandardMaterial({ map: padTex, roughness: 0.85 }) : flatMat({ map: padTex }));
      pad.receiveShadow = true;
      pad.rotation.x = -Math.PI / 2; pad.position.set(pc1.x, 0.004, pc1.z); st.grp.add(pad);
      // a flat gate behind the heroes, in the colour of the station's hero
      var gate = new T.Group(); gate.position.set(b.x, 0, b.z - 8.4); st.grp.add(gate);
      [-2.7, 2.7].forEach(function (x) { gate.add(slab("rect", 0.55, 2.7, colr, 0.4, x, 1.35, 0)); });
      gate.add(slab("rect", 6.5, 0.62, col.mix(colr, "#ffffff", 0.3), 0.4, 0, 2.85, 0));
      gate.add(slab("circle", 1.34, 1.34, "#FFFFFF", 0.16, 0, 2.85, 0.24));
      var mc = canvas(256, 256), mg = mc.getContext("2d");
      mg.fillStyle = C.surface; mg.beginPath(); mg.arc(128, 128, 122, 0, 7); mg.fill();
      mg.lineWidth = 18; mg.strokeStyle = colr; mg.beginPath(); mg.arc(128, 128, 108, 0, 7); mg.stroke();
      mg.fillStyle = C.ink; mg.textAlign = "center"; mg.textBaseline = "middle"; mg.font = "700 140px " + HEAD; mg.fillText(U.ar(k + 1), 128, 140);
      var med = new T.Mesh(new T.CircleGeometry(0.62, 48), flatMat({ map: tex(mc), transparent: true, side: T.DoubleSide }));
      med.position.set(0, 2.85, 0.33); gate.add(med);
      // the beacon: a soft beam of light over the station while it waits for the pupil
      var bm = new T.MeshBasicMaterial({ color: C.accent2, transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide });
      st.beam = new T.Mesh(new T.CylinderGeometry(0.35, 0.8, 14, 24, 1, true), bm);
      st.beam.position.set(pc1.x, 7, pc1.z); st.beam.visible = false; st.grp.add(st.beam);
      st.ring = new T.Mesh(new T.RingGeometry(3.45, 3.95, 64), flatMat({ color: C.accent2, transparent: true, opacity: 0, depthWrite: false }));
      st.ring.rotation.x = -Math.PI / 2; st.ring.position.set(pc1.x, 0.01, pc1.z); st.grp.add(st.ring);
      st.hit = new T.Mesh(new T.PlaneGeometry(8, 7), flatMat({ transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      st.hit.position.set(pc1.x, 3, pc1.z); st.grp.add(st.hit);
      (function (st) { st.hit.userData = { onPick: function () { if (G.wait === st.k) travel(st.k); }, live: function () { return G.wait === st.k; } }; })(st);
      stPicks.push(st.hit);
      // stepping stones from the last pad to this one, on a gentle curve
      var len = pc0.distanceTo(pc1), ctrl = new T.Vector3((pc0.x + pc1.x) / 2 + (k % 2 ? 2.2 : -2.2), 0, (pc0.z + pc1.z) / 2);
      for (var d = 0; d <= len; d += 1.15) {
        var u = d / len, q = new T.Vector3()
          .addScaledVector(pc0, (1 - u) * (1 - u)).addScaledVector(ctrl, 2 * u * (1 - u)).addScaledVector(pc1, u * u);
        if (q.distanceTo(pc1) < 3.7 || (k && q.distanceTo(pc0) < 3.7) || (!k && q.distanceTo(pc0) < 1.8)) continue;
        var s1 = new T.Mesh(stoneGeo[n % 4], stoneMat[n % 7]);
        s1.rotation.x = -Math.PI / 2; s1.rotation.z = n * 0.7; s1.position.set(q.x, 0.05, q.z); s1.receiveShadow = true; st.grp.add(s1); n++;
      }
      // "shape trees" on both sides of the path: thick plane shapes on a stem, swaying in the wind
      for (var j = 0; j < 6; j++) {
        var side = j % 2 ? 1 : -1, tx = b.x + side * (5.4 + rnd() * 3.2), tz = b.z + 3 - rnd() * 13, hk = Math.floor(rnd() * 5);
        var tree = new T.Group(); tree.position.set(tx, 0, tz);
        tree.add(slab("rect", 0.16, 1.3, STEM, 0.16, 0, 0.65, 0, false));
        tree.add(shapeHead(hk, HC[(j + k * 3) % 7], 0, 1.55, FILM ? 0.46 : 0.3));
        tree.scale.setScalar(0.9 + rnd() * 0.6); st.grp.add(tree);
        spin.push({ o: tree, wind: 0.045, ph: rnd() * 6, st: st });
      }
      // round bushes (film look): soft green clumps at the edge of the valley
      if (FILM) for (var bu = 0; bu < 4; bu++) bush(st, b.x + (bu % 2 ? 1 : -1) * (8.6 + rnd() * 2.4), b.z + 2 - rnd() * 14);
      // flowers by the path: a circle on a stem
      for (var fl = 0; fl < 6; fl++) {
        var fs = fl % 2 ? 1 : -1, fw = new T.Group(), pcl = HC[(fl + k * 2) % 7];
        fw.position.set(b.x + fs * (4 + rnd() * 2.4), 0, b.z + 4 - rnd() * 9);
        fw.add(slab("rect", 0.07, 0.5, "#16A34A", 0.06, 0, 0.25, 0, false));
        fw.add(slab("circle", 0.38, 0.38, pcl, 0.1, 0, 0.6, 0, false));
        fw.add(slab("circle", 0.15, 0.15, pcl === "#FACC15" ? "#FFFFFF" : "#FACC15", 0.08, 0, 0.6, 0.07, false));
        fw.scale.setScalar(0.9 + rnd() * 0.5); st.grp.add(fw);
        spin.push({ o: fw, wind: 0.14, ph: rnd() * 6, st: st });
      }
      // thick plane shapes floating above the far side of the station
      for (var f = 0; f < 4; f++) {
        var fk = Math.floor(rnd() * 5), yy = 2.3 + rnd() * 1.4;
        var m = shapeHead(fk, HC[(f + k) % 7], b.x + (rnd() * 2 - 1) * 5.5, yy, 0.24);
        m.position.z = b.z - 10 - rnd() * 4; m.scale.setScalar(0.6);
        m.userData = { y: yy, k: f + k, spin: (f % 2 ? 1 : -1) * (0.08 + 0.03 * f), st: st };
        st.grp.add(m); decor.push(m);
      }
      st.arena = new T.Group(); st.arena.position.copy(b); root.add(st.arena);
      makeSign(st); landmark(st); greyable(st);
      ST.push(st);
    }
    makeBirds(root);
    if (FILM) makeMotes(root);
    // the button that starts the trip to the glowing station (HTML: crisp, keyboard friendly)
    goBtn = U.el("button", "btn g3-go", ""); goBtn.type = "button"; goBtn.hidden = true;
    goBtn.addEventListener("click", function () { if (G.wait >= 0) travel(G.wait); });
    stage.appendChild(goBtn);
  }
  function pathX(z) {                  // x of the path at z (the stations swing left and right)
    var k = -z / STEP, last = total - 1;
    if (k <= 0) return XS[0]; if (k >= last) return XS[last % XS.length];
    var k0 = Math.floor(k), f = k - k0, e = f * f * (3 - 2 * f);
    return XS[k0 % XS.length] * (1 - e) + XS[(k0 + 1) % XS.length] * e;
  }
  function heightAt(x, z) {            // flat valley along the path, rolling hills outside it
    var zEnd = -(total - 1) * STEP - 17, zStart = STEP + 5;
    var out = Math.max(Math.abs(x - pathX(z)) - 12.5, 0) + (z > zStart ? z - zStart : z < zEnd ? zEnd - z : 0);
    if (out <= 0) return 0;
    var t = Math.min(1, out / 15), e = t * t * (3 - 2 * t);
    var n = 0.55 + 0.45 * Math.sin(x * 0.11 + 1.7) * Math.cos(z * 0.09 - 0.4) + 0.25 * Math.sin(x * 0.31 + z * 0.17);
    return e * (2.6 + 5.2 * n);
  }
  function terrain(gt, mid) {
    var g = new T.PlaneGeometry(240, 240, 150, 150); g.rotateX(-Math.PI / 2);
    var pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
    var low = new T.Color(TH.ground), high = new T.Color(col.mix(TH.ground, "#FFFFFF", 0.22)), deep = new T.Color(TH.tuft[0]), c = new T.Color();
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i) + mid, h = heightAt(x, z);
      pos.setY(i, h);
      var v = 0.5 + 0.5 * Math.sin(x * 0.23 + 0.5) * Math.sin(z * 0.19 + 1.1);
      c.copy(low).lerp(deep, 0.35 * v).lerp(high, Math.min(1, h / 7));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new T.BufferAttribute(cols, 3)); g.computeVertexNormals();
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 0.95, metalness: 0 }));
    m.position.z = mid; m.receiveShadow = true;
    return m;
  }
  function bush(st, x, z) {
    if (!BLOB) BLOB = new T.IcosahedronGeometry(1, 3);
    var g = new T.Group(), m = clay(col.mix(TH.hill, "#14532D", 0.15)), m2 = clay(col.mix(TH.hill, "#FFFFFF", 0.18));
    g.position.set(x, 0, z);
    [[0, 0.5, 0, 0.62, m], [0.62, 0.36, 0.12, 0.46, m2], [-0.55, 0.34, 0.08, 0.44, m2], [0.2, 0.72, -0.2, 0.4, m2]].forEach(function (b) {
      var s = new T.Mesh(BLOB, b[4]); s.position.set(b[0], b[1], b[2]); s.scale.setScalar(b[3]); s.castShadow = true; s.receiveShadow = true; g.add(s);
    });
    g.scale.setScalar(0.9 + rnd() * 0.5); st.grp.add(g);
    spin.push({ o: g, wind: 0.025, ph: rnd() * 6, st: st });
  }
  function skyClouds(g) {              // soft white clouds drifting far away (not the cloud of forgetting: no face, white)
    var cv = canvas(256, 128), cg = cv.getContext("2d");
    [[70, 82, 44], [118, 64, 56], [170, 80, 42], [205, 92, 30], [44, 96, 28]].forEach(function (b) {
      var rg = cg.createRadialGradient(b[0], b[1] - 8, 4, b[0], b[1], b[2]);
      rg.addColorStop(0, "#FFFFFF"); rg.addColorStop(0.85, "#F1F5F9"); rg.addColorStop(1, "rgba(241,245,249,0)");
      cg.fillStyle = rg; cg.beginPath(); cg.arc(b[0], b[1], b[2], 0, 7); cg.fill();
    });
    var t = tex(cv);
    for (var i = 0; i < 9; i++) {
      var mt = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }); mt.toneMapped = false;
      var sp = new T.Sprite(mt), a = -1.9 + i * 0.47 + rnd() * 0.2, el = 0.07 + rnd() * 0.1, r = 96, sc = 18 + rnd() * 14;
      sp.position.set(Math.sin(a) * r, Math.tan(el) * r, -Math.cos(a) * r); sp.scale.set(sc, sc / 2, 1); sp.renderOrder = -1;
      sp.userData = { a: a, el: el, r: r, v: 0.004 + rnd() * 0.004 };
      g.add(sp); clouds.push(sp);
    }
  }
  function makeMotes(root) {           // tiny specks of light floating in the sun, near the camera
    var n = 46, pos = new Float32Array(n * 3), cv = canvas(32, 32), cg = cv.getContext("2d"), rg = cg.createRadialGradient(16, 16, 1, 16, 16, 16);
    rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.4, "rgba(255,246,214,.7)"); rg.addColorStop(1, "rgba(255,246,214,0)");
    cg.fillStyle = rg; cg.fillRect(0, 0, 32, 32);
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
    var m = new T.PointsMaterial({ size: 0.16, map: tex(cv), transparent: true, depthWrite: false, opacity: 0.85, sizeAttenuation: true }); m.toneMapped = false;
    motes = new T.Points(g, m); motes.userData.seed = [];
    for (var i = 0; i < n; i++) motes.userData.seed.push([rnd() * 20 - 10, rnd() * 4 + 0.6, rnd() * 18 - 12, rnd() * 6, 0.2 + rnd() * 0.4]);
    motes.frustumCulled = false; root.add(motes);
  }

  /* ---------- «بلدة الأبطال»: free Kenney kits (CC0) round each place, and «صيّاد الأشكال» ---------- */
  var TOWN = { m: {}, ok: false }, HUNT = null;
  var TOWN_FILES = {
    n: ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "flower_redA", "flower_yellowA", "flower_purpleA", "mushroom_redGroup", "rock_largeA", "plant_bushDetailed",
      "tent_detailedOpen", "campfire_stones", "log_stack", "crop_pumpkin", "grass_large", "lily_large", "fence_simple"],
    f: ["wall", "wall-door", "wall-window-shutters", "wall-window-round", "wall-wood", "wall-wood-door", "wall-wood-window-shutters", "wall-wood-window-round", "roof-gable", "windmill", "fountain-round", "stall-red", "stall-green", "cart", "lantern", "chimney", "tree", "tree-high-round"],
    p: ["boat-row-small", "structure-platform-dock", "barrel", "crate", "flag-high", "palm-straight", "palm-bend", "rocks-sand-a", "chest"]
  };
  var SHAPE_AR = { circle: { one: "دائرة", pl: "دوائر", def: "الدوائر" }, tri: { one: "مثلث", pl: "مثلثات", def: "المثلثات" },
    sq: { one: "مربع", pl: "مربعات", def: "المربعات" }, rect: { one: "مستطيل", pl: "مستطيلات", def: "المستطيلات" } };
  var SHAPE_COL = { circle: "#F87171", tri: "#34D399", sq: "#A78BFA", rect: "#FB923C" };
  var HUNT_OF = { wheel: ["circle", "tri", "sq"], port: ["tri", "circle", "rect"], tower: ["sq", "circle", "tri"], gate: ["rect", "circle", "tri"] };
  function loadTown() {
    var Loader = T.GLTFLoader || (window.THREE && window.THREE.GLTFLoader);
    if (!Loader) return;
    var loader = new Loader(), jobs = [];
    Object.keys(TOWN_FILES).forEach(function (kit) {
      TOWN_FILES[kit].forEach(function (nm) {
        jobs.push(new Promise(function (res) { loader.load("models/town/" + kit + "/" + nm + ".glb", function (g) { TOWN.m[kit + ":" + nm] = g.scene; res(); }, undefined, function () { res(); }); }));
      });
    });
    return Promise.race([Promise.all(jobs), new Promise(function (r) { setTimeout(r, 15000); })]).then(function () {
      if (Object.keys(TOWN.m).length < 25) return;
      try { ST.forEach(buildTown); TOWN.ok = true; } catch (e) { if (window.console) console.warn("town", e); }
    });
  }
  function piece(id, x, y, z, sc, ry, parent) {
    var src = TOWN.m[id]; if (!src) return null;
    var o = src.clone(true); o.position.set(x, y, z); o.scale.setScalar(sc || 1); o.rotation.y = ry || 0; parent.add(o);
    return o;
  }
  // real look: the kits' mint leaves and grass become the green of real leaves (other colours stay as they are)
  var NATURAL = "  { vec3 c0 = diffuseColor.rgb; float teal = smoothstep(0.04, 0.2, min(c0.g, c0.b) - c0.r) * (1.0 - smoothstep(0.12, 0.3, abs(c0.g - c0.b)));\n" +
    "    diffuseColor.rgb = mix(c0, vec3(c0.g * 0.36, c0.g * 0.62, c0.g * 0.2), teal * 0.9); }\n";
  function townMat(m0, u) {           // the kit's material, matte, with a grey that follows the place
    var m = m0.clone(); m.metalness = 0; m.roughness = Math.max(0.7, m.roughness || 0);
    if (m.map && !m.map.userData.nn) { m.map.userData.nn = true; m.map.magFilter = m.map.minFilter = T.NearestFilter; m.map.generateMipmaps = false; m.map.needsUpdate = true; }
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uGrey = u;
      sh.fragmentShader = "uniform float uGrey;\n" + sh.fragmentShader.replace("#include <color_fragment>",
        "#include <color_fragment>\n" + (REAL ? NATURAL : "") + "  float gL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gL * 0.7 + 0.3), uGrey);");
    };
    return m;
  }
  function townGrey(st, grp) {
    var c = padCentre(st.k), wp = new T.Vector3();
    grp.updateMatrixWorld(true);
    grp.traverse(function (o) {
      if (!o.isMesh || o.userData.keep) return;
      var u = { value: st.grey };
      o.material = Array.isArray(o.material) ? o.material.map(function (m) { return townMat(m, u); }) : townMat(o.material, u);
      o.castShadow = true; o.receiveShadow = true;
      o.getWorldPosition(wp);
      var d = Math.hypot(wp.x - c.x, wp.z - c.z); st.tint.push({ u: u, d: d }); st.maxD = Math.max(st.maxD, d);
    });
  }
  function house(st, x, z, ry, cells, stone) {   // a cottage from the kit's wall and roof pieces; its front looks along +z
    var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; st.town.add(g);
    var sc = new T.Group(); sc.scale.setScalar(2); g.add(sc);
    var W = stone ? "f:wall" : "f:wall-wood";
    for (var i = 0; i < cells; i++) {
      var cx = i - (cells - 1) / 2;
      piece(i === 0 ? W + "-door" : W + "-window-shutters", cx, 0, 0, 1, -Math.PI / 2, sc);
      piece(i % 2 ? W + "-window-round" : W, cx, 0, 0, 1, Math.PI / 2, sc);
      if (i === 0) piece(W + "-window-shutters", cx, 0, 0, 1, Math.PI, sc);
      if (i === cells - 1) piece(W + "-window-round", cx, 0, 0, 1, 0, sc);
      piece("f:roof-gable", cx, 1, 0, 1, 0, sc);
    }
    piece("f:chimney", (cells - 1) / 2, 0.9, -0.25, 1, 0, sc);
    g.userData.r = cells + 0.6;
    return g;
  }
  function buildTown(st) {
    var b = st.b, k = st.k, sd = k % 2 ? 1 : -1, lm = st.lm.position, R = mulberry(97 + k * 13);
    st.town = new T.Group(); st.grp.add(st.town);
    var foot = [];
    function at(o, r) { if (o) foot.push([o.position.x, o.position.z, r]); return o; }
    // the town square on the landmark's side, its fronts turned to the training ground; the hunt camera looks at it
    var face = -sd * Math.PI / 2, port = st.kind === "port", Zc = b.z - (port ? 3.0 : 4.0);   // one row of fronts: stall, cottage, pole, long cottage
    st.hz = Zc;
    var H1 = at(house(st, b.x + sd * 7.2, Zc + 2.2, face, 1, st.kind === "gate"), 1.9);
    var H2 = at(house(st, b.x + sd * 7.6, Zc - 2.6, face, 2, st.kind === "gate"), 2.8);
    var stall = at(piece(st.kind === "tower" || st.kind === "gate" ? "f:stall-green" : "f:stall-red", b.x + sd * 6.2, 0, Zc + 4.3, 1.8, face, st.town), 1.2);
    at(piece("f:cart", H1.position.x + sd * 2.3, 0, H1.position.z + 0.6, 1.6, 0.4, st.town), 0.9);
    at(piece("f:lantern", b.x - sd * 4.4, 0, b.z - 0.6, 1.5, 0, st.town), 0.4);
    var trees = ["n:tree_oak", "n:tree_default", "n:tree_detailed", "n:tree_fat"];
    for (var i = 0; i < 4; i++) {
      var q = i % 2 ? 1 : -1;
      at(piece(trees[(i + k) % 4], b.x + q * (9.8 + R() * 1.8), 0, b.z + 2 - R() * 14, 2.8 + R() * 0.8, R() * 6, st.town), 1.2);
    }
    [["n:flower_redA", -0.8], ["n:flower_yellowA", 0.9], ["n:flower_purpleA", 0.2]].forEach(function (f, j) {
      piece(f[0], H1.position.x - sd * (1.9 + j * 0.2), 0, H1.position.z + f[1], 2.6, R() * 6, st.town);
      piece(f[0], H2.position.x - sd * 2.5, 0, H2.position.z + f[1] * 1.8, 2.6, R() * 6, st.town);
    });
    piece("n:plant_bushDetailed", H2.position.x - sd * 1.6, 0, H2.position.z - 2.6, 2.6, 0, st.town);
    if (st.kind === "wheel") {             // the park: a fountain at the way in, mushrooms by the trees
      at(piece("f:fountain-round", b.x - sd * 3.3, 0, b.z + 1.8, 1.3, 0, st.town), 1.5);
      piece("n:mushroom_redGroup", b.x - sd * 6.2, 0, b.z - 6.5, 3, 0, st.town);
      piece("n:rock_largeA", b.x - sd * 8.2, 0, b.z - 2, 2.2, 0.6, st.town);
    } else if (port) {                     // the harbour: a dock behind the pond, a rowing boat, barrels, palms, a chest
      var dk = at(piece("p:structure-platform-dock", lm.x + sd * 1.5, 0, lm.z - 3.9, 1, sd * 0.3, st.town), 1.4);
      piece("p:flag-high", dk.position.x + 0.6, 1.3, dk.position.z - 0.4, 0.7, 0, st.town);
      piece("p:barrel", dk.position.x - 1.5, 0, dk.position.z + 1.1, 0.6, 0, st.town);
      piece("p:crate", dk.position.x - 0.6, 0, dk.position.z - 1.5, 0.75, 0.4, st.town);
      piece("p:chest", stall.position.x + sd * 1.4, 0, stall.position.z - 1.2, 0.7, face, st.town);
      var boat = piece("p:boat-row-small", lm.x - sd * 1.2, 0.03, lm.z + 1.3, 0.55, sd * 0.8, st.town);
      if (boat) spin.push({ o: boat, bob: k * 1.3, y0: 0.03, st: st });
      at(piece("p:palm-straight", lm.x + sd * 3.9, 0, lm.z - 1.6, 1.0, 0, st.town), 1);
      at(piece("p:palm-bend", lm.x - sd * 3.4, 0, lm.z - 3.6, 1.0, sd * 2.2, st.town), 1);
      piece("p:rocks-sand-a", lm.x + sd * 4.4, 0, lm.z + 2.6, 0.42, 0.5, st.town);
    } else if (st.kind === "tower") {      // the town of squares: a windmill turning on the long cottage
      var hub = new T.Group(); hub.position.set(0, 3.1, 1.35); H2.add(hub);
      piece("f:windmill", 0, 0, 0, 0.75, Math.PI / 2, hub);
      spin.push({ o: hub, rz: 0.9, st: st });
      at(piece("f:cart", b.x - sd * 7.6, 0, b.z - 3.2, 1.6, 0.3, st.town), 0.9);
    } else {                                // the gate of names: stone houses, a lantern, a fountain
      piece("f:lantern", b.x - sd * 4.4, 0, b.z - 7.5, 1.5, 0, st.town);
      at(piece("f:fountain-round", b.x - sd * 7.6, 0, b.z - 3.0, 1.1, 0, st.town), 1.3);
    }
    // the other side of the road: a cottage, a camp with a tent, a campfire and logs, pumpkins and a fence
    var H3 = at(house(st, b.x - sd * 7.6, b.z - 10.2, sd * Math.PI / 2, 1, st.kind === "gate"), 1.9);
    at(piece("n:tent_detailedOpen", b.x - sd * 8.6, 0, b.z - 6.4, 3.2, sd * 1.2, st.town), 1.5);
    at(piece("n:campfire_stones", b.x - sd * 6.2, 0, b.z - 8.6, 3, 0, st.town), 0.8);
    at(piece("n:log_stack", H3.position.x - sd * 0.2, 0, H3.position.z + 1.9, 3, 0.3, st.town), 0.8);
    [0, 1].forEach(function (i) { piece("n:crop_pumpkin", H3.position.x + sd * (1.9 + i * 0.3), 0, H3.position.z - 0.6 + i * 1.1, 2.4, R() * 6, st.town); });
    [0, 1].forEach(function (i) { piece("n:fence_simple", b.x - sd * 5.0, 0, b.z - 4.2 - i * 2, 2, Math.PI / 2, st.town); });
    if (port) [[-1.2, 0.4], [1.0, -1.1], [0.2, 1.6]].forEach(function (l) { piece("n:lily_large", lm.x + l[0], 0.02, lm.z + l[1], 3, R() * 6, st.town); });
    // a game world, not a diagram: the shape trees, clay bushes and slab flowers give way to the kit's trees, bushes and flowers
    var TREES = ["n:tree_oak", "f:tree-high-round", "n:tree_default", "n:tree_detailed", "f:tree", "n:tree_fat"], FLOW = ["n:flower_redA", "n:flower_yellowA", "n:flower_purpleA"], small = [];
    spin.filter(function (q) { return q.st === st && q.o.parent === st.grp && q.base == null && (q.wind === 0.045 || q.wind === 0.025 || q.wind === 0.14); }).forEach(function (q, i) {
      var o = q.o.position, w = q.wind; q.o.visible = false;
      if (foot.some(function (f) { return Math.hypot(o.x - f[0], o.z - f[1]) < f[2] + 0.9; })) return;
      var id = w === 0.045 ? TREES[(i + k) % TREES.length] : w === 0.025 ? (i % 2 ? "n:plant_bushDetailed" : "n:grass_large") : FLOW[i % 3];
      var sc = w === 0.045 ? (id.charAt(0) === "f" ? 1.25 + R() * 0.3 : 2.6 + R() * 0.9) : w === 0.025 ? 2.6 + R() * 0.6 : 2.4 + R() * 0.5;
      var m = piece(id, o.x, 0, o.z, sc, R() * 6, st.town);
      if (m) { spin.push({ o: m, wind: w * 0.4, ph: R() * 6, st: st }); if (w === 0.14) small.push(m); }
    });
    townGrey(st, st.town);
    small.forEach(function (m) { m.traverse(function (o) { o.castShadow = false; }); });
    // «صيّاد الأشكال»: shape signs on the cottages, on the stall and on a pole; 3 are the place's shape
    var sh = HUNT_OF[st.kind], order = [sh[0], sh[1], sh[0], sh[2], sh[0]];
    for (var r = 0; r < k; r++) order.push(order.shift());
    var pole = new T.Group(); pole.position.set(b.x + sd * 5.9, 0, Zc + 0.3); pole.rotation.y = face; st.town.add(pole);
    var pm = slab("rect", 0.1, 2.3, "#64748B", 0.1, 0, 1.15, 0, false); pm.userData.keep = true; pm.castShadow = true; pole.add(pm);
    var spots = [[H1, sd * 0.55, 1.75, 1.28], [H2, -1.0, 1.75, 1.28], [H2, 1.0, 1.75, 1.28], [st.town, stall.position.x, 2.95, stall.position.z], [pole, 0, 2.6, 0.08]];
    st.hunt = spots.map(function (sp, i) { return huntTarget(st, sp[0], sp[1], sp[2], sp[3], order[i], order[i] === sh[0], (i * 0.9 + k) % 3 - 1); });
    st.hunt[3].g.rotation.y = face;
    st.hkind = sh[0];
    setGrey(st, st.grey);
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function huntTarget(st, parent, x, y, z, kind, ok, tilt) {
    var g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    var w = kind === "rect" ? 1.4 : 1.05, h = kind === "rect" ? 0.78 : 1.05;
    var back = slab(kind, w * 1.45, h * 1.45, "#FFFFFF", 0.07, 0, 0, -0.06, false);
    var face = slab(kind, w, h, SHAPE_COL[kind], 0.14, 0, 0, 0.03, false);
    g.rotation.z = kind === "circle" ? 0 : tilt * (kind === "sq" ? Math.PI / 4 : 0.35);
    [back, face].forEach(function (m) { m.userData.keep = true; m.castShadow = true; g.add(m); });
    var c0 = face.material.color.clone(), pc = padCentre(st.k), wp = g.getWorldPosition(new T.Vector3());
    st.tint.push({ m: face.material, c0: c0, gr: new T.Color("#64748B"), d: Math.hypot(wp.x - pc.x, wp.z - pc.z) });   // dark ink on a white board while the place is grey; its colour when found
    var pick = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), flatMat({ transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
    pick.userData.keep = true; g.add(pick);
    var t = { g: g, face: face, c0: c0, kind: kind, ok: ok, found: false, st: st };
    pick.userData = { keep: true, onPick: function () { huntPick(t); }, live: function () { return !!HUNT && HUNT.ready && HUNT.k === st.k && !t.found; } };
    stPicks.push(pick);
    return t;
  }
  function huntPose(k) {   // turned to the town's row of fronts, far enough back that all five signs fit the screen
    var b = stationBase(k), sd = k % 2 ? 1 : -1, cam = sceneEl.camera, th = Math.tan(cam.fov * DEG / 2) * cam.aspect;
    var d = Math.min(13.5, Math.max(8.5, 4.4 / (th * 0.8))), y = 2.0 + d * 0.17;
    return { p: new T.Vector3(b.x + sd * (5.9 - d), y, (ST[k].hz || b.z - 4) + 0.35), pitch: -Math.atan((y - 1.6) / d) / DEG, yaw: -sd * 90 };
  }
  function hunt(k, done) {
    var st = ST[k];
    if (!TOWN.ok || !st.hunt) { done(); return; }
    var nm = SHAPE_AR[st.hkind], need = st.hunt.filter(function (t) { return t.ok && !t.found; }).length;
    if (!need) { done(); return; }
    var h = HUNT = { k: k, n: 0, need: need, done: done, hint: null, ready: false };
    G.busy = true; stage.classList.add("g3-far"); goBtn.hidden = true;
    kindPrompt("صيّاد الأشكال", "«" + st.name + "»"); say("");
    keysBox.innerHTML = "";
    // the camera turns to the town first; the question comes when it has stopped (never move under a question)
    moveCam(huntPose(k), U.reduced() ? 200 : 1400, 0.5, function () {
      if (HUNT !== h) return;
      h.ready = true;
      kindPrompt("صيّاد الأشكال", "اعثر على " + U.ar(need) + " " + nm.pl + " في «" + st.name + "»");
      say("ابحث في المباني حولك، واضغط على " + nm.def + ".");
      var hb = U.el("button", "btn ghost g3-hintbtn", "ساعدني 💡"); hb.type = "button";
      hb.addEventListener("click", function () { huntHint(); });
      stage.appendChild(hb); h.hb = hb;
    });
    var b = stationBase(k), sd = k % 2 ? 1 : -1;
    cloudSlide(cloud ? huntPose(k).p.x - sd * 1.8 - cloud.userData.x : 0);          // the cloud drifts behind the camera while we look at the town
  }
  function cloudSlide(to) {
    if (!cloud) return;
    var d0 = cloud.userData.dx || 0;
    tw(U.reduced() ? 100 : 1300, function (p) { cloud.userData.dx = d0 + (to - d0) * easeIO(p); }, function () { cloud.userData.dx = to; });
  }
  function huntHint() {
    if (!HUNT || !HUNT.ready) return;
    var t = ST[HUNT.k].hunt.filter(function (x) { return x.ok && !x.found; })[0];
    if (!t) return;
    if (HUNT.hint === t) { huntPick(t); return; }                     // pressed again: it counts (the keyboard way)
    HUNT.hint = t;
    tw(1800, function (p) { t.g.scale.setScalar(1 + 0.32 * Math.abs(Math.sin(p * Math.PI * 3)) * (1 - p * 0.5)); }, function () { t.g.scale.setScalar(1); });
    say("انظر إلى الشكل الذي يقفز! اضغط عليه، أو اضغط «ساعدني» مرة أخرى.");
  }
  function huntPick(t) {
    if (!HUNT || !HUNT.ready || t.found || HUNT.k !== t.st.k) return;
    var nm = SHAPE_AR[t.st.hkind], wp = t.g.getWorldPosition(new T.Vector3());
    if (!t.ok) {     // wrong: the soft knock and a small shake side to side (the shape is not turned: it stays the same shape)
      U.sfx.wrong();
      var x0 = t.g.position.x;
      tw(420, function (p) { t.g.position.x = x0 + Math.sin(p * Math.PI * 6) * 0.07 * (1 - p); }, function () { t.g.position.x = x0; });
      say("انظر جيدًا: هذا الشكل " + SHAPE_AR[t.kind].one + "، ونحن نبحث عن " + nm.def + ".");
      return;
    }
    t.found = true; HUNT.n += 1; HUNT.hint = null;
    U.sfx.right(); burst(wp, t.c0.getStyle(), 12, 0.9);
    setTimeout(function () { sfx("sparkle"); }, 120);   // found: its colour comes back with a sparkle
    var g0 = t.face.material.color.clone();
    tw(500, function (p) { t.face.material.color.copy(g0).lerp(t.c0, p); t.g.scale.setScalar(1 + 0.35 * Math.sin(Math.PI * p)); });
    if (HUNT.n < HUNT.need) { say("أحسنت! هذا الشكل " + nm.one + ". وجدتَ " + U.ar(HUNT.n) + " من " + U.ar(HUNT.need) + ".", "good"); return; }
    var h = HUNT, k = h.k; HUNT = null; keysBox.innerHTML = ""; if (h.hb) h.hb.remove();
    say("أحسنت يا صيّاد الأشكال! وجدتَ " + nm.def + " كلها. هيا إلى التحدي.", "good");
    setTimeout(function () { cloudSlide(0); moveCam(arenaPose(k), U.reduced() ? 200 : 1200, 0.3, h.done); }, U.reduced() ? 300 : 1300);
  }

  /* ---------- the cinematic lens: HDR target -> quarter-size blur -> depth of field + bloom + grade -> screen ---------- */
  function lensInit(rd) {
    if (!LENS.on || !rd || !rd.capabilities.isWebGL2) { LENS.on = false; return; }
    var V2 = new T.Vector2(), qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new T.Scene();
    var quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qScene.add(quad);
    var VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
    function rt(w, h, opt) { var r = new T.WebGLRenderTarget(w, h, Object.assign({ type: T.HalfFloatType, depthBuffer: false }, opt || {})); r.texture.generateMipmaps = false; return r; }
    var full = rt(4, 4, { samples: 4, depthBuffer: true, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    var a = rt(2, 2), b = rt(2, 2);
    a.texture.minFilter = a.texture.magFilter = b.texture.minFilter = b.texture.magFilter = T.LinearFilter;
    var down = new T.ShaderMaterial({ uniforms: { tSrc: { value: null }, px: { value: new T.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: "uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv + px * vec2(-1.,-1.)).rgb + texture2D(tSrc, vUv + px * vec2(1.,-1.)).rgb + texture2D(tSrc, vUv + px * vec2(-1.,1.)).rgb + texture2D(tSrc, vUv + px * vec2(1.,1.)).rgb; gl_FragColor = vec4(min(c * 0.25, vec3(8.)), 1.); }" });
    var blur = new T.ShaderMaterial({ uniforms: { tSrc: { value: null }, dir: { value: new T.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: "uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.227; c += (texture2D(tSrc, vUv + dir * 1.385).rgb + texture2D(tSrc, vUv - dir * 1.385).rgb) * 0.316; c += (texture2D(tSrc, vUv + dir * 3.231).rgb + texture2D(tSrc, vUv - dir * 3.231).rgb) * 0.070; gl_FragColor = vec4(c, 1.); }" });
    var fin = new T.ShaderMaterial({
      uniforms: { tSharp: { value: full.texture }, tBlur: { value: a.texture }, tDepth: { value: full.depthTexture }, focus: { value: 8 }, near: { value: 0.05 }, far: { value: 160 }, bloom: { value: 0.32 },
        res: { value: new T.Vector2(1, 1) }, projY: { value: 1 } },
      defines: REAL && !FX.low ? { AO: 1 } : {},
      vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: [
        "#include <packing>",
        "uniform sampler2D tSharp, tBlur, tDepth; uniform float focus, near, far, bloom, projY; uniform vec2 res; varying vec2 vUv;",
        "float vz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }",
        "void main(){",
        "  vec3 sh = texture2D(tSharp, vUv).rgb, bl = texture2D(tBlur, vUv).rgb;",
        "  float d = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, near, far);",
        "  #ifdef AO",
        "  float occ = 0.0, rpx = clamp(0.55 * projY / d, 2.5, 38.0), j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283;",
        "  for (int i = 0; i < 12; i++) {",
        "    float fi = float(i), an = fi * 2.39996 + j, rr = rpx * (0.25 + 0.75 * fract(fi * 0.618 + 0.1));",
        "    float dz = d - vz(vUv + vec2(cos(an), sin(an)) * rr / res);",
        "    occ += smoothstep(0.03, 0.12, dz) * (1.0 - smoothstep(0.5, 1.4, dz));",
        "  }",
        "  float ao = 1.0 - 0.5 * occ / 12.0;",
        "  sh *= ao; bl *= mix(ao, 1.0, 0.5);",
        "  #endif",
        "  float coc = max(smoothstep(focus * 1.45, focus * 4.2, d) * 0.88, smoothstep(focus * 0.3, focus * 0.12, d) * 0.6);",
        "  vec3 col = mix(sh, bl, coc);",
        "  float lb = dot(bl, vec3(0.2126, 0.7152, 0.0722));",
        "  col += bl * smoothstep(0.95, 2.2, lb) * bloom;",                 /* soft glow round bright, sunlit parts */
        "  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));",
        "  col = mix(vec3(l), col, 1.07);",                                  /* a little richer colour */
        "  col *= mix(vec3(0.97, 0.99, 1.04), vec3(1.04, 1.0, 0.955), smoothstep(0.08, 0.9, l));",   /* cool shade, warm light */
        "  gl_FragColor = vec4(max(col, 0.0), 1.0);",
        "  #include <tonemapping_fragment>",
        "  #include <colorspace_fragment>",
        "}"].join("\n") });
    var orig = rd.render.bind(rd), w0 = 0, h0 = 0;
    function pass(mat, target) { quad.material = mat; rd.setRenderTarget(target); orig(qScene, qCam); }
    rd.render = function (scene, cam) {
      if (!LENS.on || scene !== sceneEl.object3D || rd.xr.isPresenting) return orig(scene, cam);
      rd.getDrawingBufferSize(V2);
      var w = V2.x | 0, h = V2.y | 0, qw = Math.max(2, w >> 2), qh = Math.max(2, h >> 2);
      if (w !== w0 || h !== h0) { w0 = w; h0 = h; full.setSize(w, h); a.setSize(qw, qh); b.setSize(qw, qh); }
      var prev = rd.getRenderTarget();
      rd.setRenderTarget(full); orig(scene, cam);
      down.uniforms.tSrc.value = full.texture; down.uniforms.px.value.set(1 / w, 1 / h); pass(down, a);
      blur.uniforms.tSrc.value = a.texture; blur.uniforms.dir.value.set(1 / qw, 0); pass(blur, b);
      blur.uniforms.tSrc.value = b.texture; blur.uniforms.dir.value.set(0, 1 / qh); pass(blur, a);
      fin.uniforms.focus.value = LENS.focus; fin.uniforms.near.value = cam.near; fin.uniforms.far.value = cam.far;
      fin.uniforms.res.value.set(w, h); fin.uniforms.projY.value = cam.projectionMatrix.elements[5] * 0.5 * h;
      pass(fin, prev);
    };
    LENS.ready = true;
  }
  function focusTick(dt) {             // the lens focuses on what matters: Captain Circle, the heroes, or where the camera looks
    if (!LENS.on || !camEl) return;
    var o = camObj(), dy = Math.tan(-o.rotation.x), ground = dy > 0.05 ? Math.min(28, o.position.y / dy) : 24, want = ground;
    if (KEY.obj && KEY.want) want = o.position.distanceTo(KEY.c);          // a learn line: the lit shape is the sharpest thing
    else if (o.position.y < EYE + 0.3) want = -HERO_Z + 0.4;               // in the training ground: the heroes
    else if (document.body.classList.contains("g3-film") && cloud && cloud.visible) want = o.position.distanceTo(cloud.position);
    else if (guide && guide.visible) want = Math.max(ground, o.position.distanceTo(guide.position) + 0.4);   // the captain and the way ahead stay sharp
    LENS.focus += (Math.max(2.5, want) - LENS.focus) * (1 - Math.exp(-dt * 4));
  }
  function cine(on) { if (stage) stage.classList.toggle("g3-cine", !!on && !U.reduced()); }
  function titleCard(top, big) {       // the film title, like the opening of an animated film
    if (U.reduced() || !stage) return;
    var t = U.el("div", "g3-title"); t.setAttribute("aria-hidden", "true");
    t.appendChild(U.el("span", "g3-title-top", top)); t.appendChild(U.el("span", "g3-title-big", big));
    stage.appendChild(t); setTimeout(function () { t.remove(); }, 5200);
  }
  function heroShot(st) {              // the camera swings round the place and rises while the colour comes back
    var o = camObj(), c = padCentre(st.k), aim = c.clone().add(new T.Vector3(0, 1.4, -1.2));
    var p0 = o.position.clone(), r0 = Math.max(4, Math.hypot(p0.x - aim.x, p0.z - aim.z)), a0 = Math.atan2(p0.x - aim.x, p0.z - aim.z), side = st.k % 2 ? -1 : 1;
    var pitch0 = o.rotation.x, yaw0 = o.rotation.y, aimV = new T.Vector3();
    cine(true); stage.classList.add("g3-far");
    tw(2600, function (p) {
      var e = easeIO(p), ang = a0 + side * 0.62 * e, r = r0 + 4.2 * e;
      o.position.set(aim.x + Math.sin(ang) * r, p0.y + 3.6 * e, aim.z + Math.cos(ang) * r);
      aimV.copy(aim).sub(o.position);
      var yaw = Math.atan2(-aimV.x, -aimV.z), pitch = Math.atan2(aimV.y, Math.hypot(aimV.x, aimV.z)), k = Math.min(1, p * 3);
      o.rotation.set(pitch0 + (pitch - pitch0) * k, yaw0 + (yaw - yaw0) * k, 0);
    }, function () { cine(false); });
  }
  function filmTick(now) {
    if (!FILM) return;
    clouds.forEach(function (sp) { var u = sp.userData, a = u.a + now / 1000 * u.v; sp.position.set(Math.sin(a) * u.r, Math.tan(u.el) * u.r, -Math.cos(a) * u.r); });
    if (motes && camEl) {
      var p = motes.geometry.attributes.position, cp = camEl.object3D.position;
      motes.userData.seed.forEach(function (s2, i) {
        var y = (s2[1] + now / 1000 * s2[4]) % 4.6;
        p.setXYZ(i, cp.x + s2[0] + Math.sin(now / 1700 + s2[3]) * 0.4, 0.4 + y, cp.z - 4 + s2[2] + Math.cos(now / 2100 + s2[3]) * 0.4);
      });
      p.needsUpdate = true;
      motes.material.opacity = 0.55 + 0.3 * Math.sin(now / 700);
    }
  }
  function realSky(root, grad) {      // the Blender sky: background + light; the gradient sky stays until the picture has loaded
    new T.TextureLoader().load(REAL_IMG, function (t) {
      t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace;
      var sc3 = sceneEl.object3D;
      sc3.background = t; sc3.environment = t;
      // the picture's centre is straight ahead (-z); three.js puts +x there: turn it a quarter round
      if (sc3.backgroundRotation) sc3.backgroundRotation.set(0, REAL_YAW, 0);
      if (sc3.environmentRotation) sc3.environmentRotation.set(0, REAL_YAW, 0);
      if ("environmentIntensity" in sc3) sc3.environmentIntensity = 0.6;
      if ("backgroundIntensity" in sc3) sc3.backgroundIntensity = 1;
      grad.visible = false;
    });
  }
  var REAL_YAW = Math.PI / 2;
  function horizon(root, mid) {       // far hills and a far town of plane shapes: the world looks deep
    var hillM = [0.3, 0.5].map(function (f) { var m = flatMat({ color: col.mix(TH.hill, C.bg, f) }); m.fog = false; return m; });
    for (var i = 0; i < 30; i++) {
      var a = i / 30 * Math.PI * 2 + rnd() * 0.1, r = (i % 2 ? 74 : 66), rad = 9 + rnd() * 10;
      var h = new T.Mesh(new T.ShapeGeometry(shapeOf("semi", rad * 2), 24), hillM[i % 2]);
      h.position.set(Math.sin(a) * r, -0.6, mid - Math.cos(a) * r); h.lookAt(0, -0.6, mid); root.add(h);
    }
    for (var j = 0; j < 24; j++) {
      var b = j / 24 * Math.PI * 2 + 0.13, rr2 = 60 + rnd() * 3, w = 2.4 + rnd() * 2.8, hh = 4 + rnd() * 9;
      var tm = flatMat({ color: col.mix(HC[j % 7], C.bg, 0.35) }); tm.fog = false;
      var town = new T.Group(); town.position.set(Math.sin(b) * rr2, 0, mid - Math.cos(b) * rr2); town.lookAt(0, 0, mid); root.add(town);
      var body = new T.Mesh(new T.PlaneGeometry(w, hh), tm); body.position.y = hh / 2; town.add(body);
      var top = j % 3, tg = top === 0 ? new T.ShapeGeometry(shapeOf("tri", w * 1.1, w * 0.8)) : top === 1 ? new T.CircleGeometry(w * 0.42, 28) : null;
      if (tg) { var tp = new T.Mesh(tg, tm); tp.position.y = hh + (top === 0 ? w * 0.4 : w * 0.2); town.add(tp); }
    }
  }
  function sunDisc(g) {               // a cartoon sun with turning rays, far away in the sky
    var s = new T.Group(); s.position.copy(new T.Vector3(-0.55, 0.12, -1).normalize().multiplyScalar(104)); s.lookAt(0, 0, 0); g.add(s);
    var gc = canvas(128, 128), gg = gc.getContext("2d"), rg = gg.createRadialGradient(64, 64, 10, 64, 64, 64);
    rg.addColorStop(0, "rgba(253,224,71,.9)"); rg.addColorStop(1, "rgba(253,224,71,0)"); gg.fillStyle = rg; gg.fillRect(0, 0, 128, 128);
    function part(geo, o, z) { o.depthWrite = false; var m = new T.Mesh(geo, flatMat(o)); m.material.fog = false; m.position.z = z; m.renderOrder = -1; return m; }
    s.add(part(new T.PlaneGeometry(34, 34), { map: tex(gc), transparent: true }, 0));
    var rays = new T.Group(); s.add(rays);
    for (var i = 0; i < 12; i++) { var r = part(new T.ShapeGeometry(shapeOf("tri", 2.2, 3)), { color: "#FDE047" }, 0.1), a = i * Math.PI / 6; r.position.set(Math.cos(a) * 8.6, Math.sin(a) * 8.6, 0.1); r.rotation.z = a - Math.PI / 2; rays.add(r); }
    s.add(part(new T.CircleGeometry(6.2, 48), { color: "#FACC15" }, 0.2));
    spin.push({ o: rays, rz: 0.07 });
  }
  function makeBirds(root) {           // cartoon gulls circling over the places
    for (var i = 0; i < 2 * total; i++) {
      var k = i % total, b0 = stationBase(k), bird = new T.Group();
      var body = slab("circle", 0.3, 0.3, "#FFFFFF", 0.2, 0, 0, 0); body.rotation.y = Math.PI / 2; bird.add(body);
      var beak = slab("tri", 0.12, 0.16, "#F59E0B", 0.05, 0, 0, -0.2, false); beak.rotation.x = -Math.PI / 2; bird.add(beak);
      var wl = new T.Group(), wr = new T.Group(); wl.position.x = -0.06; wr.position.x = 0.06; bird.add(wl); bird.add(wr);
      [[wl, -1], [wr, 1]].forEach(function (w) {
        var m = slab("tri", 0.4, 0.5, "#7DD3FC", 0.05, 0, 0, 0);
        m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -w[1]), new T.Vector3(w[1], 0, 0), new T.Vector3(0, 1, 0)));
        m.position.x = w[1] * 0.25; w[0].add(m);
      });
      bird.userData = { cx: b0.x + (i % 2 ? -4.5 : 4.5), cz: b0.z - 7 - (i % 3), r: 3.5 + rnd() * 2.5, y: 4.4 + rnd() * 1.8,
        w: (i % 2 ? 1 : -1) * (0.38 + rnd() * 0.2), a0: rnd() * 6.3, ph: rnd() * 6, wl: wl, wr: wr };
      bird.scale.setScalar(1.3); root.add(bird); birds.push(bird);
    }
  }
  function loadModels() {
    var need = { cloud: true, circle: true };
    LV.forEach(function (L) { heroesOf(L).forEach(function (h) { need[h] = true; }); });
    var Loader = T.GLTFLoader || (window.THREE && window.THREE.GLTFLoader);
    var ids = Object.keys(need);
    if (!Loader) return Promise.resolve();
    var loader = new Loader();
    var jobs = ids.map(function (id) {
      return new Promise(function (res) {
        loader.load("models/" + id + ".glb", function (g) { toonify(g.scene); models[id] = g.scene; anims[id] = g.animations || []; res(); }, undefined, function () { res(); });
      });
    });
    var all = Promise.all(jobs);
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 12000); })]).then(function () {
      if (models.cloud && !cloud) makeCloud();
      makeGuide();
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
      w.userData.anim = rigAnim(obj, id);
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
    var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3()), s = 1.8 / (sz.x || 1);
    obj.scale.setScalar(s);
    obj.position.set(-(box.min.x + box.max.x) / 2 * s, -(box.min.y + box.max.y) / 2 * s, -(box.min.z + box.max.z) / 2 * s);
    cloud = new T.Group(); cloud.add(obj);
    cloud.userData = { x: 0, y: 2.2, s: 1, anim: rigAnim(obj, "cloud", "float") };
    cloud.visible = false;
    sceneEl.object3D.add(cloud);
  }
  function cloudAt(k) {
    if (!cloud) return;
    var b = stationBase(k);
    cloud.userData.x = b.x + 1.7; cloud.userData.y = 2.55;
    cloud.position.set(b.x + 1.7, 2.55, b.z - 6.2);
  }
  /* Captain Circle, who walks ahead of the camera from station to station */
  function makeGuide() {
    guide = new T.Group();
    guide.add(heroModel("circle"));
    guide.scale.setScalar(0.82);
    guide.visible = false;
    sceneEl.object3D.add(guide);
  }

  /* ---------- hero animations (clips in the GLB: idle, wave, jump; cloud: float) ---------- */
  function rigAnim(obj, id, first) {
    var clips = anims[id];
    if (!clips || !clips.length || !T.AnimationMixer) return null;
    var mixer = new T.AnimationMixer(obj), a = { mixer: mixer, act: {}, cur: null, timer: null };
    clips.forEach(function (c) { a.act[c.name] = mixer.clipAction(c); });
    if (a.act.jump) { a.act.jump.setLoop(T.LoopOnce, 1); a.act.jump.clampWhenFinished = false; }
    mixer.addEventListener("finished", function () { play(a, "idle"); });
    mixers.push(a);
    var f = first || "idle";
    if (a.act[f]) { a.act[f].play(); a.act[f].time = Math.random() * 2; a.cur = f; }
    return a;
  }
  /* play a clip; `ms` = go back to idle after that many milliseconds */
  function play(a, name, ms) {
    if (!a || !a.act[name] || U.reduced()) return false;
    if (a.timer) { clearTimeout(a.timer); a.timer = null; }
    var next = a.act[name], prev = a.cur ? a.act[a.cur] : null;
    if (prev === next && name === "idle") return true;
    next.reset(); next.setEffectiveWeight(1); next.play();
    if (prev && prev !== next) prev.crossFadeTo(next, 0.18, false);
    a.cur = name;
    if (ms) a.timer = setTimeout(function () { play(a, "idle"); }, ms);
    return true;
  }
  function animOf(t) { return t && t.model ? t.model.userData.anim : null; }

  /* ---------- star bursts (sprites face the camera) ---------- */
  function burst(pos, color, count, power) {
    if (U.reduced() || !starTex) return;
    var mat = new T.SpriteMaterial({ map: starTex, color: new T.Color(color), transparent: true, depthWrite: false });
    mat.toneMapped = false;
    var bits = [], root = sceneEl.object3D;
    for (var i = 0; i < count; i++) {
      var sp = new T.Sprite(mat), a = Math.random() * Math.PI * 2, up = 0.6 + Math.random() * 0.9;
      sp.position.copy(pos); sp.scale.setScalar(0.16 + Math.random() * 0.14);
      sp.userData.v = new T.Vector3(Math.cos(a) * (power || 1), up * (power || 1), Math.sin(a) * 0.5 * (power || 1));
      root.add(sp); bits.push(sp);
    }
    tw(1100, function (p) {
      bits.forEach(function (sp) {
        var v = sp.userData.v;
        sp.position.set(pos.x + v.x * p * 1.6, pos.y + v.y * p * 1.8 - 1.4 * p * p, pos.z + v.z * p * 1.6);
        sp.material.rotation = p * 3;
      });
      mat.opacity = 1 - p * p;
    }, function () { bits.forEach(function (sp) { root.remove(sp); }); mat.dispose(); });
  }
  function shockwave(st, color) {
    if (U.reduced()) return;
    var ring = new T.Mesh(new T.RingGeometry(0.9, 1.15, 64), flatMat({ color: color, transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    var c = padCentre(st.k); ring.position.set(c.x, 0.02, c.z);
    sceneEl.object3D.add(ring);
    tw(900, function (p) { ring.scale.setScalar(1 + p * 3.6); ring.material.opacity = 1 - p; },
      function () { sceneEl.object3D.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
  }

  /* ---------- animation ---------- */
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function easeBack(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function tw(dur, fn, done) {
    if (U.reduced()) dur = Math.min(dur, 180);
    tweens.push({ t0: performance.now(), dur: dur, fn: fn, done: done });
  }
  function twStop(t) { var i = t ? tweens.indexOf(t) : -1; if (i >= 0) tweens.splice(i, 1); }

  /* ---------- learning first: the pupil reads or chooses → nothing moves, the camera is locked ---------- */
  var HOLD = 0, EXP = { on: false, done: {} };      // EXP: the «اكتشفْ!» card (discover() below)
  function choosing() {
    if (G.mode !== "3d") return false;
    if (EXP.on) return true;          // the «اكتشفْ!» card is open
    if (HUNT) return !!HUNT.ready;
    return !G.busy && (BOSS.on || (G.wait === -1 && cards.length > 0));
  }
  function holdIdle(on) {      // the heroes rest in their plain pose (the idle clip's first frame) while the pupil compares shapes
    targets.forEach(function (t) {
      var a = animOf(t), act = a && a.act.idle;
      if (!act || a.cur !== "idle") return;
      if (on && !act.paused) { act.time = 0; act.paused = true; }
      else if (!on && act.paused) act.paused = false;
    });
  }

  /* ---------- key light (the eye goes to the brightest spot): the shape a hero talks about gets a soft daylight glow and a
     little light of its own, and the lens focuses on it; the rest of the view dims by at most 13 % (never dark, never gold —
     gold means right). ---------- */
  var KEY = { obj: null, st: null, f: 0, want: 0, mats: [], tints: [], halo: null, c: null, r: 1, el: null }, KEYW = null, KD = null, KEYL = null;
  function keyOn(obj, st) {
    keyOff(true);
    if (!obj || !sceneEl) return;
    obj = obj.userData.focus || obj;      // a landmark may name its main shape (the wheel of the circles' park)
    KEY.st = st || null;
    KEYW = KEYW || new T.Color(1, 0.98, 0.94); KD = KD || new T.Vector3();
    obj.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(obj), sz = box.getSize(new T.Vector3());
    KEY.obj = obj; KEY.c = box.getCenter(new T.Vector3()); KEY.r = Math.min(3, Math.max(0.6, Math.max(sz.x, sz.y) * 0.5)); KEY.want = 1; KEY.mats = [];
    obj.traverse(function (o) {
      var m = o.isMesh ? o.material : null;
      if (m && m.emissive && KEY.mats.indexOf(m) < 0) { m.userData.e0 = m.emissive.clone(); KEY.mats.push(m); }
    });
    // in a grey place the light also brings back a little of the shape's own colour, so its outline stands out against the
    // bright sky; the full colour still comes back only when the task is solved
    KEY.tints = KEY.st ? KEY.st.tint.filter(function (t) { return t.m && KEY.mats.indexOf(t.m) >= 0; }) : [];
    if (!KEY.halo) {
      var hc = canvas(128, 128), hg = hc.getContext("2d"), rg = hg.createRadialGradient(64, 64, 2, 64, 64, 64);
      rg.addColorStop(0, "rgba(255,255,255,.9)"); rg.addColorStop(0.4, "rgba(255,253,246,.5)"); rg.addColorStop(1, "rgba(255,253,246,0)");
      hg.fillStyle = rg; hg.fillRect(0, 0, 128, 128);
      var hm = new T.SpriteMaterial({ map: tex(hc), transparent: true, depthWrite: false, opacity: 0, fog: false }); hm.toneMapped = false;
      KEY.halo = new T.Sprite(hm); sceneEl.object3D.add(KEY.halo);
    }
    KEY.halo.visible = true; KEY.halo.scale.setScalar(KEY.r * 3);
    if (!KEY.el) { KEY.el = U.el("div", "g3-key"); KEY.el.setAttribute("aria-hidden", "true"); stage.appendChild(KEY.el); }
  }
  function keyOff(now) {
    KEY.want = 0;
    if (!now) return;
    KEY.mats.forEach(function (m) { if (m.userData.e0) m.emissive.copy(m.userData.e0); });
    (KEY.tints || []).forEach(function (t) { tintSet(t, KEY.st.grey); });
    KEY.mats = []; KEY.tints = []; KEY.obj = null; KEY.f = 0;
    if (KEYL) KEYL.intensity = 0;
    if (KEY.halo) { KEY.halo.visible = false; KEY.halo.material.opacity = 0; }
    if (KEY.el) KEY.el.style.opacity = "0";
    var vg0 = stage && stage.querySelector(".g3-vignette"); if (vg0) vg0.style.opacity = "";
  }
  function keyTick(dt) {
    if (!KEY.obj) return;
    KEY.f += (KEY.want - KEY.f) * Math.min(1, dt * 3.5);
    if (!KEY.want && KEY.f < 0.01) { keyOff(true); return; }
    var f = KEY.f, cp = camObj().position;
    KEY.mats.forEach(function (m) { m.emissive.copy(m.userData.e0).lerp(KEYW, 0.1 * f); });
    KEY.tints.forEach(function (t) { tintSet(t, KEY.st.grey * (1 - 0.5 * f)); });
    KD.subVectors(KEY.c, cp).normalize();
    if (KEYL) {                       // the spot keeps the shape's own shading: lit faces brighten, the sky and the town do not
      var dk = Math.max(1, cp.distanceTo(KEY.c));
      KEYL.position.set(cp.x - KD.z * 1.6, cp.y + 2.4, cp.z + KD.x * 1.6);
      KEYL.target.position.copy(KEY.c);
      KEYL.angle = Math.max(0.08, Math.min(0.7, Math.atan(KEY.r * 1.35 / dk)));
      KEYL.intensity = 1.25 * f;
    }
    KEY.halo.position.copy(KEY.c).addScaledVector(KD, KEY.r * 0.9);      // behind the shape: a glow round it, never a veil over it
    KEY.halo.material.opacity = 0.42 * f;
    var s = toScreen(KEY.halo, 0), fr = frame(), d = Math.max(1, cp.distanceTo(KEY.c));
    var rad = KEY.r / d / Math.tan(sceneEl.camera.fov * DEG / 2) * fr.h / 2;
    KEY.el.style.setProperty("--kx", Math.round(s.x) + "px"); KEY.el.style.setProperty("--ky", Math.round(s.y) + "px");
    KEY.el.style.setProperty("--kr", Math.round(Math.max(60, rad)) + "px");
    KEY.el.style.opacity = f.toFixed(3);
    var vg = stage.querySelector(".g3-vignette"); if (vg) vg.style.opacity = (1 - f).toFixed(3);   // the key's soft vignette replaces the usual one: together they never dim more than 13 %
  }

  /* ---------- camera grammar: push-in on a learn line, crane on a win (heroShot), locked on every challenge ---------- */
  var LEARN = { k: -1, tw: null };
  function camGlide(to, dur, done) { moveCam(to, dur, 0, done); return tweens[tweens.length - 1]; }
  function learnShot(k) {      // turn to the place's landmark (the shape the hero talks about) — a medium shot — then a slow push-in (≈5 %)
    var st = ST[k];
    LEARN.k = k; LEARN.tw = null;
    if (!st || !st.lm || !KEY.c || U.reduced()) return;
    var p0 = arenaPose(k).p, c = KEY.c;
    p0.x += (c.x > p0.x ? 1 : -1) * 2.9;           // a step to the landmark's side: the station's gate stays out of the line of sight
    var v = new T.Vector3(c.x - p0.x, 0, c.z - p0.z), D = v.length();
    v.normalize();
    // the free window of the picture: below the level card, above the story card (taller on a phone)
    var cam = sceneEl.camera, th = Math.tan(cam.fov * DEG / 2), tw2 = th * cam.aspect, fr = frame(), lr = $("level").getBoundingClientRect();
    var sr = sceneEl.canvas.getBoundingClientRect(), topF = Math.max(0.05, Math.min(0.3, (lr.bottom - sr.top) / Math.max(1, fr.h)));
    var botF = fr.w < 600 || fr.h < 600 ? 0.64 : 0.73, avail = Math.max(0.3, botF - topF), mid = 1 - (topF + botF);   // mid: the window's centre in NDC
    // how close: the shape fills about 70 % of that window's height (a phone's narrow screen comes closer)
    var box = new T.Box3().setFromObject(KEY.obj), sz = box.getSize(new T.Vector3());
    var want = Math.max(sz.y / 2 / (0.7 * avail * th), Math.max(sz.x, sz.z) / 2 / (0.8 * tw2)), f1 = Math.max(0.12, Math.min(0.36, 1 - want / D));
    var up = Math.atan(mid * th) / DEG;            // aim below the shape so it sits in the middle of the free window
    function pose(f) {
      var p = p0.clone().addScaledVector(v, D * f); p.y = EYE + 0.35;
      var dx = c.x - p.x, dz = c.z - p.z;
      return { p: p, yaw: Math.atan2(-dx, -dz) / DEG, pitch: Math.atan2(c.y - p.y, Math.hypot(dx, dz)) / DEG - up };
    }
    LEARN.tw = camGlide(pose(f1), 1400, function () { if (LEARN.k === k) LEARN.tw = camGlide(pose(f1 + 0.05), 8000); });
  }
  function learnEnd() { twStop(LEARN.tw); LEARN.tw = null; LEARN.k = -1; keyOff(false); }
  function toArena(k, next) {  // every challenge starts from the locked training-ground shot
    var a = arenaPose(k), o = camObj();
    if (o.position.distanceTo(a.p) < 0.02 && Math.abs(o.rotation.y) < 0.002 && Math.abs(o.rotation.x - a.pitch * DEG) < 0.002) { next(); return; }
    moveCam(a, U.reduced() ? 200 : 900, 0, next);
  }
  function step(now) {
    var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0; lastNow = now;
    for (var m = 0; m < mixers.length; m++) mixers[m].mixer.update(dt);
    if (skyG && camEl) skyG.position.copy(camEl.object3D.position);
    if (SUN && camEl) { var cp = camEl.object3D.position; SUNV.set(cp.x, 0, cp.z - 8); SUN.target.position.copy(SUNV); SUN.position.set(SUNV.x + 10, 13, SUNV.z + 6); }   // from the right: shadows fall to the left, where the camera sees them
    if (!FX.done) speedGuard(now);
    mistTick(now);
    if (!U.reduced()) filmTick(now);
    focusTick(dt);
    walkTick(dt, now);
    GS.tick(now);
    ST.forEach(function (st) {
      var on = G.wait === st.k || (G.wait === -3 && !G.lap);
      if (on) {
        var w = 0.5 + 0.5 * Math.sin(now / 320);
        st.beam.visible = true; st.beam.material.opacity = 0.2 + 0.16 * w;
        st.ring.material.opacity = 0.45 + 0.45 * w; st.ring.scale.setScalar(1 + 0.05 * w);
      } else if (st.beam.visible || st.ring.material.opacity) {
        st.beam.visible = false; st.ring.material.opacity = 0;
      }
    });
    for (var i = tweens.length - 1; i >= 0; i--) {
      var t = tweens[i];
      if (!t) continue;
      var p = Math.min(1, (now - t.t0) / t.dur);
      t.fn(p);
      if (p >= 1) { tweens.splice(tweens.indexOf(t), 1); if (t.done) t.done(); }
    }
    var calm = U.reduced(), still = choosing();
    // learning first: while the pupil reads a question or chooses, the heroes, the cards and the cloud hold still
    HOLD += ((still ? 1 : 0) - HOLD) * Math.min(1, dt * 6);
    holdIdle(still);
    keyTick(dt);
    if (!calm) {
      targets.forEach(function (t, k) {      // a quiet bob; heroes always face the camera (no turning)
        t.bob.position.y = Math.sin(now / 520 + k * 1.3) * 0.03 * (1 - HOLD);
      });
      spin.forEach(function (q) {     // a grey place is frozen; a place given back its colour dances for a moment
        var life = q.st ? 1 - q.st.grey : 1, fun = q.st && q.st.party > now ? 3 : 1, sp = life * fun;
        if (q.rz) q.o.rotation.z += q.rz * dt * sp;
        if (q.bob != null) { q.o.position.y = q.y0 + Math.sin(now / 700 + q.bob) * 0.07 * sp; q.o.rotation.z = Math.sin(now / 900 + q.bob) * 0.06 * sp; }
        if (q.sway) q.o.rotation.y = Math.sin(now / 2400 + (q.ph || 0)) * q.sway * life;
        if (q.wind) q.o.rotation.z = (q.base || 0) + Math.sin(now / 1100 + q.ph) * q.wind * sp;
        if (q.wave) q.o.scale.x = 1 + Math.sin(now / 260 + q.ph) * 0.18 * sp;
        if (q.blink) q.o.scale.setScalar(1 + (0.5 + 0.5 * Math.sin(now / 380)) * 0.35 * life);
      });
      decor.forEach(function (m) { var u = m.userData, life = u.st ? 1 - u.st.grey : 1; m.rotation.z += u.spin * 0.016 * life; m.position.y = u.y + Math.sin(now / 1800 + u.k) * 0.08 * life; });
      birds.forEach(function (b) {
        var u = b.userData, a = u.a0 + now / 1000 * u.w;
        b.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(now / 900 + u.ph) * 0.25, u.cz + Math.sin(a) * u.r);
        b.rotation.y = Math.atan2(Math.sin(a) * u.w, -Math.cos(a) * u.w); b.rotation.z = -Math.sign(u.w) * 0.25;
        var f = Math.sin(now / 120 + u.ph) * 0.7; u.wl.rotation.z = f; u.wr.rotation.z = -f;
      });
      ripples.forEach(function (r) { var life = r.st ? 1 - r.st.grey : 1, q = (now / 2400 + r.ph) % 1; r.m.scale.setScalar(0.3 + q * r.r); r.m.material.opacity = 0.75 * (1 - q) * life; });
      if (cloud && cloud.visible) { cloud.position.x = cloud.userData.x + (cloud.userData.dx || 0) + Math.sin(now / 2600) * (BOSS.on ? 0.6 : 0.35) * (1 - 0.85 * HOLD); }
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
      if (hit) hit.userData.onPick(); else if (WALK) walkTap(e.clientX, e.clientY);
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
    var live = picks.concat(stPicks).filter(function (m) { return m.userData.live && m.userData.live(); });
    var hits = RAY.intersectObjects(live, false);
    return hits.length ? hits[0].object : null;
  }

  /* ---------- screen helpers ---------- */
  function frame() {
    var cv = sceneEl.canvas, a = cv.clientWidth / Math.max(1, cv.clientHeight);
    return { a: a, th: Math.tan(baseFov() * DEG / 2), w: cv.clientWidth, h: cv.clientHeight };
  }
  /* game mode on a tall phone screen: see as wide as a 0.78 frame would (the old page's stage), so nothing at the sides of a
     place is cut off; the extra height shows more sky and ground. Wider screens keep FOV. */
  function baseFov() {
    if (!GAME || !sceneEl || !sceneEl.canvas) return FOV;
    var cv = sceneEl.canvas, a = cv.clientWidth / Math.max(1, cv.clientHeight), A = 0.78;
    return a >= A ? FOV : Math.min(92, 2 * Math.atan(Math.tan(FOV * DEG / 2) * A / a) / DEG);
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
    // one meaning per look: selected = blue · right = warm gold-yellow · wrong = a soft grey dim (never red)
    rr(g, x, y, w, h, r); g.fillStyle = st === "sel" ? col.mix(C.surface, C.accent, 0.1) : st === "ok" ? col.mix(C.surface, C.accent2, 0.18) : st === "bad" ? "#EDF0F4" : C.surface; g.fill(); g.restore();
    g.save(); rr(g, x, y, w, h, r); g.clip(); g.fillStyle = st === "bad" ? "#CBD5E1" : C.accent2; g.fillRect(x, y, w, 18); g.restore();
    var bw = st === "sel" || st === "ok" ? 12 : st === "bad" ? 7 : 3;
    var bc = st === "sel" ? C.accent : st === "bad" ? "#A7B1C2" : st === "ok" ? C.accent2 : col.mix(C.surface, C.ink, 0.14);
    rr(g, x + bw / 2, y + bw / 2, w - bw, h - bw, r - bw / 2); g.lineWidth = bw; g.strokeStyle = bc; g.stroke();
    g.globalAlpha = st === "bad" ? 0.5 : 1;
    if (c.item.free) { drawFree(g, c.item.free, CW / 2, 147, 236); g.globalAlpha = 1; if (c.tex) c.tex.needsUpdate = true; return; }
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
    g.globalAlpha = 1;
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
    var top = L.type === "order" ? -0.44 : -0.28, bot = !GAME ? -0.97 : f.a < 0.78 ? -0.9 : -0.94, nC = cards.length;   // game mode: clear of the phone's home bar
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
  /* fly a card (camera child) to a point in the world, then hand it to `parent` keeping its place.
     Film grammar: a short wind-up (the card pulls back and crouches), a flight on an arc with a whoosh (stretched a little,
     banking into the turn — its face always stays to the pupil), then a squash and a soft thud on landing and a settle with
     one small bounce. Reduced motion: no flight — the card fades out and fades in at its place. */
  function fly(c, parent, local, size, then) {
    c.state = "flying";
    var cam = camObj(), m = c.mesh, mat = m.material;
    parent.updateMatrixWorld(true);
    var dest = parent.localToWorld(local.clone());
    cam.updateMatrixWorld(true);
    var to = cam.worldToLocal(dest), from = m.position.clone(), s0 = m.scale.x;   // `size`: the final scale in camera space
    function attach() { m.rotation.set(0, 0, 0); m.scale.setScalar(size); parent.attach(m); c.state = "placed"; }
    if (U.reduced()) {
      var o0 = mat.opacity;
      tw(140, function (p) { mat.opacity = o0 * (1 - p); }, function () {
        m.position.copy(to); attach();
        tw(180, function (p) { mat.opacity = o0 * p; }, function () { mat.opacity = o0; sfx("thud", 0.45); if (then) then(); });
      });
      return;
    }
    var back = new T.Vector3().subVectors(from, to).setY(0).normalize().multiplyScalar(0.05), a = from.clone().add(back);
    a.y -= 0.03;
    var dist = a.distanceTo(to), h = 0.2 + 0.16 * Math.min(2.5, dist), side = to.x > a.x ? -1 : 1, FLY = 620;
    tw(170, function (p) {                                   // anticipation: pull back and crouch
      var e = easeOut(p);
      m.position.lerpVectors(from, a, e);
      m.scale.set(s0 * (1 + 0.05 * e), s0 * (1 - 0.1 * e), s0);
    }, function () {
      sfx("whoosh", Math.max(0.6, Math.min(2, dist / 1.5)), FLY / 1000);
      tw(FLY, function (p) {
        var e = 0.5 * p + 0.25 * (1 - Math.cos(Math.PI * p)), st = Math.sin(Math.PI * p), cr = Math.max(0, 1 - p / 0.14);
        var s = s0 + (size - s0) * e;
        m.position.lerpVectors(a, to, e); m.position.y += h * 4 * e * (1 - e);   // a parabola: up, then falling into the landing
        m.scale.set(s * (1 - 0.07 * st + 0.05 * cr), s * (1 + 0.1 * st - 0.1 * cr), s);
        m.rotation.z = side * 0.2 * st;
      }, function () {
        attach(); sfx("thud", 0.5);
        if (size < 0.1) { if (then) then(); return; }        // swallowed by a hero (the battle): nothing left to squash
        var bx = m.scale.x, by = m.scale.y, ease = KIT && KIT.ease ? KIT.ease.settle : easeOut;
        tw(300, function (p) {                               // squash on landing, then settle (6 % overshoot, one small bounce)
          var q = ease(p);
          m.scale.x = bx * (1.12 - 0.12 * q); m.scale.y = by * (0.86 + 0.14 * q);
        }, function () { m.scale.x = bx; m.scale.y = by; if (then) then(); });
      });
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
    rg.addColorStop(0, "rgba(15,23,42,.2)"); rg.addColorStop(1, "rgba(15,23,42,0)");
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
    ST[G.lv].arena.add(t.group); allHeroes.push(t);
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
  function heroTop(t) { t.group.updateMatrixWorld(true); return t.group.localToWorld(new T.Vector3(0, HERO_H * 0.85, 0)); }
  function celebrate(t, delay) {
    setTimeout(function () {
      if (t.hidden) showHero(t);
      burst(heroTop(t), HERO[t.id].color, 14, 1.1);
      if (play(animOf(t), "jump")) return;
      hop(t, 0.55, 900);
    }, delay || 0);
  }
  /* a hop without the GLB clip: crouch (anticipation), stretch up, squash on landing, settle. x/y only — a flat hero
     always faces the camera (it never turns side-on). */
  function hop(t, hgt, ms) {
    var j = t.jump;
    tw(ms, function (p) {
      var sx = 1, sy = 1, y = 0;
      if (p < 0.2) { var a = Math.sin(Math.PI * p / 0.2); sy = 1 - 0.12 * a; sx = 1 + 0.08 * a; }                       // crouch
      else if (p < 0.78) { var q = (p - 0.2) / 0.58; y = hgt * 4 * q * (1 - q); var s = Math.max(0, 1 - Math.abs(q - 0.25) / 0.35); sy = 1 + 0.12 * s; sx = 1 - 0.08 * s; }
      else { var r = (p - 0.78) / 0.22, d = Math.sin(Math.PI * Math.min(1, r * 1.6)) * (1 - r * 0.4); sy = 1 - 0.15 * d; sx = 1 + 0.1 * d; }   // land, squash, settle
      j.position.y = y; j.scale.set(sx, sy, 1);
    }, function () { j.position.y = 0; j.scale.set(1, 1, 1); });
  }
  function showHero(t) {      // a hero comes back with its name: it pops in (overshoot) with a sparkle, then waves
    t.hidden = false; t.shadow.visible = true; sfx("sparkle");
    tw(620, function (p) { t.jump.scale.setScalar(Math.max(0.001, easeBack(p))); }, function () { t.jump.scale.setScalar(1); play(animOf(t), "wave", 1200); });
  }
  function nod(t) {            // "not this one": a small shake, side to side (no turning)
    var x0 = t.jump.position.x;
    tw(420, function (p) { t.jump.position.x = x0 + Math.sin(p * Math.PI * 6) * 0.05 * (1 - p); }, function () { t.jump.position.x = x0; });
  }
  function cloudAway() {
    if (!cloud) return;
    var y0 = cloud.position.y;
    setTimeout(function () { sfx("whoosh", 0.7, 0.9); }, 250);
    tw(1100, function (p) { var e = easeIO(p); cloud.position.y = y0 + e * 1.4; cloud.scale.setScalar(Math.max(0.001, 1 - e)); }, function () { cloud.visible = false; });
  }
  function cloudBack() {
    if (!cloud) return;
    sfx("whoosh", 0.5, 0.8);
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
      ST[G.lv].arena.add(s.mesh);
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

  /* ---------- the journey: camera poses, the trip between stations, the finale ---------- */
  function arenaPose(k) { var b = stationBase(k); return { p: new T.Vector3(b.x, EYE, b.z), pitch: PITCH }; }
  function overviewPose(k) { var b = stationBase(k < 0 ? 0 : k); return { p: new T.Vector3(b.x, 6.2, (k < 0 ? STEP : b.z) + 4.5), pitch: -30 }; }
  function camPose() { var o = camObj(); return { p: o.position.clone(), pitch: o.rotation.x / DEG, yaw: o.rotation.y / DEG }; }
  function setCam(q) { var o = camObj(); o.position.copy(q.p); o.rotation.set(q.pitch * DEG, (q.yaw || 0) * DEG, 0); }
  function moveCam(to, dur, lift, done) {
    var from = camPose();
    tw(dur, function (p) {
      var e = easeIO(p), o = camObj();
      o.position.lerpVectors(from.p, to.p, e); o.position.y += Math.sin(Math.PI * e) * (lift || 0);
      o.rotation.set((from.pitch + (to.pitch - from.pitch) * e) * DEG, (from.yaw + ((to.yaw || 0) - from.yaw) * e) * DEG, 0);
    }, function () { setCam(to); if (done) done(); });
  }
  /* ---------- the world: one named place per level, with a sign and a landmark made of plane shapes ---------- */
  var spin = [], WALK = null, padBox = null, chevron = null, mark = null, filmTw = null;
  var joyBox = null, JOY = { x: 0, y: 0, run: false }, curFov = FOV;
  function signTex(name, color, done) {
    var c = canvas(640, 240), g = c.getContext("2d");
    g.fillStyle = "rgba(15,23,42,.14)"; rr(g, 14, 24, 612, 206, 34); g.fill();
    g.fillStyle = "#FFFFFF"; rr(g, 8, 12, 612, 206, 34); g.fill();
    g.fillStyle = done ? color : "#CBD5E1"; rr(g, 8, 12, 612, 50, 34); g.fill(); g.fillRect(8, 40, 612, 22);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = done ? INK : "#94A3B8"; fit(g, name, 520, 78, 40); g.fillText(name, 314, 146);
    g.fillStyle = done ? C.accent2 : "#E2E8F0"; g.beginPath(); g.arc(566, 38, 30, 0, 7); g.fill();
    g.fillStyle = done ? "#FFFFFF" : "#94A3B8"; g.font = "700 40px " + HEAD; g.fillText(done ? "★" : "؟", 566, 42);
    return tex(c);
  }
  function makeSign(st) {
    var pc = padCentre(st.k), side = st.k % 2 ? -1 : 1, s = new T.Group();
    s.position.set(pc.x + side * 4.2, 0, pc.z + 2.2);
    [-0.95, 0.95].forEach(function (x) { s.add(slab("rect", 0.14, 1.75, "#2563EB", 0.14, x, 0.86, -0.1)); });
    s.add(slab("rect", 2.36, 0.78, "#FFFFFF", 0.12, 0, 1.95, -0.08, false));
    st.signOn = signTex(st.name, st.color, true); st.signOff = signTex(st.name, st.color, false);
    st.board = new T.Mesh(new T.PlaneGeometry(2.6, 0.975), flatMat({ map: st.signOn, transparent: true, side: T.DoubleSide }));
    st.board.position.y = 1.95; s.add(st.board);
    st.sign = s; st.grp.add(s);
  }
  function setSign(st, done) { st.board.material.map = done ? st.signOn : st.signOff; st.board.material.needsUpdate = true; st.board.scale.x = 1; st.board.position.y = 1.95; }
  function flipSign(st, done) {
    var b = st.board, swapped = false;
    if (U.reduced()) { setSign(st, done); return; }
    tw(680, function (p) {
      b.scale.x = Math.max(0.02, Math.abs(Math.cos(Math.PI * p)));
      b.position.y = 1.95 + Math.sin(Math.PI * p) * 0.4;
      if (p >= 0.5 && !swapped) { swapped = true; b.material.map = done ? st.signOn : st.signOff; b.material.needsUpdate = true; }
    }, function () { setSign(st, done); });
  }
  /* landmarks: thick plane shapes only (the lesson is about plane shapes) */
  function mesh(geo, color, x, y, z) { var m = new T.Mesh(geo, flatMat({ color: color, side: T.DoubleSide })); m.position.set(x || 0, y || 0, z || 0); return m; }
  function wheel(st, x, z) {          // حديقة الدوائر: a big wheel (its cabins are circles, so they stay circles as it turns) and balloons
    var w = new T.Group(); w.position.set(x, 0, z); st.grp.add(w);
    [-1, 1].forEach(function (s) { var leg = slab("rect", 0.22, 3.7, "#3B82F6", 0.22, s * 0.85, 1.7, -0.3); leg.rotation.z = s * 0.26; w.add(leg); });
    w.add(slab("rect", 2.8, 0.3, "#1D4ED8", 0.7, 0, 0.15, -0.3));
    var hub = new T.Group(); hub.position.set(0, 3.4, 0); w.add(hub);
    hub.add(slab("ring", 4.4, 4.0, "#EF4444", 0.26));
    for (var i = 0; i < 8; i++) { var sp = slab("rect", 0.07, 4.0, "#F87171", 0.08, 0, 0, -0.03, false); sp.rotation.z = i * Math.PI / 8; hub.add(sp); }
    for (var j = 0; j < 8; j++) { var a = j * Math.PI / 4; hub.add(slab("circle", 0.78, 0.78, HC[j % 7], 0.3, Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.17)); }
    hub.add(slab("circle", 0.7, 0.7, "#FACC15", 0.42, 0, 0, 0.06));
    spin.push({ o: hub, rz: 0.28, st: st });
    w.userData.focus = hub;            // the key light and the camera's learn shot go to the wheel itself
    var bx = 3, bz = 1.6;
    w.add(slab("rect", 0.1, 1.1, "#475569", 0.1, bx, 0.55, bz, false));
    for (var b = 0; b < 5; b++) {
      var g = new T.Group(), ang = (b - 2) * 0.3, len = 1.4 + (b % 2) * 0.5;
      g.position.set(bx, 1.1, bz); g.rotation.z = ang; w.add(g);
      g.add(slab("rect", 0.025, len, "#475569", 0.02, 0, len / 2, 0, false));
      g.add(slab("circle", 0.64, 0.64, HC[(b * 2) % 7], 0.3, 0, len + 0.3, 0));
      spin.push({ o: g, wind: 0.09, base: ang, ph: b * 1.3, st: st });
    }
    return w;
  }
  function port(st, x, z) {          // ميناء الأشرعة: boats with triangle sails, a rectangle bridge, a lighthouse
    var w = new T.Group(); w.position.set(x, 0, z); st.grp.add(w);
    var rim = slab("ring", 7.1, 6.5, "#FCD34D", 0.2, 0, 0.06, 0, false); rim.rotation.x = -Math.PI / 2; rim.receiveShadow = true; w.add(rim);
    var pond = mesh(new T.CircleGeometry(3.3, 56), "#38BDF8", 0, 0.02, 0); pond.rotation.x = -Math.PI / 2; w.add(pond);
    for (var r = 0; r < 3; r++) {
      var rp = new T.Mesh(new T.RingGeometry(0.92, 1, 48), flatMat({ color: "#FFFFFF", transparent: true, opacity: 0, depthWrite: false }));
      rp.rotation.x = -Math.PI / 2; rp.position.set(-1 + r * 1.1, 0.04, 0.8 - r * 0.7); rp.userData.keep = true; w.add(rp);
      ripples.push({ m: rp, ph: r / 3, st: st, r: 1.6 });
    }
    w.add(slab("rect", 5.2, 0.34, "#FB923C", 0.6, 0, 1.35, -1.6));
    [-1.9, 0, 1.9].forEach(function (px) { w.add(slab("rect", 0.42, 1.2, "#F97316", 0.42, px, 0.6, -1.62)); });
    w.add(slab("rect", 5.2, 0.1, "#EA580C", 0.1, 0, 1.85, -1.6, false));
    [[-1.3, 0.9, "#34D399"], [1.2, 0.2, "#22D3EE"]].forEach(function (bt, i) {
      var boat = new T.Group(); boat.position.set(bt[0], 0.32, bt[1]); w.add(boat);
      boat.add(slab("rect", 1.5, 0.4, "#FB923C", 0.7, 0, 0, 0));
      boat.add(slab("rect", 0.07, 1.5, "#64748B", 0.07, 0, 0.9, 0, false));
      boat.add(slab("tri", 0.9, 1.05, bt[2], 0.08, 0.3, 1.0, 0.04));
      spin.push({ o: boat, bob: i * 1.9, y0: 0.32, st: st });
    });
    var lh = new T.Group(); lh.position.set(3.9, 0, -0.4); w.add(lh);
    lh.add(slab("rect", 0.8, 2.6, "#FFFFFF", 0.8, 0, 1.3, 0));
    lh.add(slab("rect", 0.84, 0.36, "#EF4444", 0.84, 0, 1.0, 0, false));
    lh.add(slab("rect", 0.84, 0.36, "#EF4444", 0.84, 0, 1.9, 0, false));
    lh.add(slab("tri", 1.1, 0.7, "#EF4444", 0.5, 0, 3.15, 0));
    var lamp = slab("circle", 0.36, 0.36, "#FACC15", 0.3, 0, 2.75, 0.3); lh.add(lamp);
    spin.push({ o: lamp, blink: true, st: st });
    return w;
  }
  function tower(st, x, z) {         // برج المربعات: squares from the biggest to the smallest, and a square kite tilted in the wind
    var w = new T.Group(); w.position.set(x, 0, z); st.grp.add(w);
    var y = 0;
    [1.6, 1.28, 1.0, 0.76, 0.54].forEach(function (sz, i) {
      w.add(slab("sq", sz, sz, ["#8B5CF6", "#A78BFA", "#6366F1", "#A78BFA", "#8B5CF6"][i], Math.max(0.3, sz * 0.5), 0, y + sz / 2, 0));
      y += sz + 0.03;
    });
    w.add(slab("rect", 0.06, 0.9, "#64748B", 0.06, 0, y + 0.45, 0, false));
    var fg = new T.Group(); fg.position.set(0.03, y + 0.66, 0); w.add(fg);
    var flag = slab("tri", 0.5, 0.62, "#F59E0B", 0.06, 0.31, 0, 0); flag.rotation.z = -Math.PI / 2; fg.add(flag);
    spin.push({ o: fg, wave: true, ph: 0, st: st });
    spin.push({ o: w, sway: 0.5, st: st });
    var kg = new T.Group(); kg.position.set(0.9, y - 0.4, 0.3); w.add(kg);
    kg.add(slab("rect", 0.02, 2.2, "#475569", 0.02, 0, 1.1, 0, false));
    var kite = slab("sq", 0.72, 0.72, "#22D3EE", 0.08, 0, 2.4, 0); kite.rotation.z = Math.PI / 4; kg.add(kite);
    kg.rotation.z = -0.5; spin.push({ o: kg, wind: 0.12, base: -0.5, ph: 1.7, st: st });
    return w;
  }
  function gateN(st, x, z) {         // بوابة الأسماء: shapes turned and upside down, still with their names
    var w = new T.Group(); w.position.set(x, 0, z); st.grp.add(w);
    [-1.5, 1.5].forEach(function (px) { w.add(slab("rect", 0.5, 3.6, "#3B82F6", 0.5, px, 1.8, 0)); });
    w.add(slab("rect", 3.9, 0.5, "#F59E0B", 0.5, 0, 3.75, 0));
    var hang = [["tri", "#10B981", -0.95, Math.PI, 0.84, 0.74], ["sq", "#8B5CF6", 0, Math.PI / 4, 0.58, 0.58], ["rect", "#F97316", 0.95, Math.PI / 2, 0.75, 0.42]];
    hang.forEach(function (h, i) {
      var g = new T.Group(); g.position.set(h[2], 2.55, 0.1); w.add(g);
      var m = slab(h[0], h[4], h[5], h[1], 0.16, 0, 0, 0); m.rotation.z = h[3]; g.add(m);
      spin.push({ o: g, rz: (i % 2 ? -1 : 1) * 0.5, st: st });
    });
    w.add(slab("circle", 1.0, 1.0, "#EF4444", 0.3, 0, 4.45, 0));
    return w;
  }
  function landmark(st) {
    var L = LV[st.k], h = heroesOf(L)[0], x = st.b.x + (st.k % 2 ? 5.6 : -5.6), z = st.b.z - 11.5;
    if (isNameLevel(L)) { st.lm = gateN(st, x, z); st.kind = "gate"; }
    else if (L.type === "order" || h === "square") { st.lm = tower(st, x, z); st.kind = "tower"; }
    else if (h === "circle") { st.lm = wheel(st, x, z); st.kind = "wheel"; }
    else { st.lm = port(st, x, z); st.kind = "port"; }
  }
  /* the cloud drains a place's colour (grey, frozen, misty) and the level gives it back in a wave of colour */
  function greyable(st) {
    st.tint = []; st.grey = 0; st.party = 0;
    var skip = [st.beam, st.ring, st.hit, st.board], c = padCentre(st.k), wp = new T.Vector3();
    st.grp.updateMatrixWorld(true);
    st.grp.traverse(function (o) {
      if (!o.isMesh || o.userData.keep || skip.indexOf(o) >= 0 || !o.material || o.material.map || !o.material.color) return;
      var m = o.material.clone(); o.material = m;
      var c0 = m.color.clone(), l = c0.r * 0.3 + c0.g * 0.59 + c0.b * 0.11;
      o.getWorldPosition(wp);
      st.tint.push({ m: m, c0: c0, gr: new T.Color(l, l, l).lerp(new T.Color(1, 1, 1), 0.3), d: Math.hypot(wp.x - c.x, wp.z - c.z) });
    });
    st.maxD = st.tint.reduce(function (a, t) { return Math.max(a, t.d); }, 1);
    makeMist(st);
  }
  function makeMist(st) {
    if (!MIST) {
      var mc = canvas(128, 128), mg = mc.getContext("2d"), rg = mg.createRadialGradient(64, 64, 6, 64, 64, 64);
      rg.addColorStop(0, "rgba(148,163,184,.9)"); rg.addColorStop(0.55, "rgba(148,163,184,.5)"); rg.addColorStop(1, "rgba(148,163,184,0)");
      mg.fillStyle = rg; mg.fillRect(0, 0, 128, 128); MIST = tex(mc);
    }
    st.mist = [];
    for (var i = 0; i < 7; i++) {
      var mm = new T.SpriteMaterial({ map: MIST, transparent: true, depthWrite: false, opacity: 0 }); mm.toneMapped = false;
      var sp = new T.Sprite(mm), x = st.b.x + (i % 2 ? 1 : -1) * (2 + rnd() * 6), y = 1.2 + rnd() * 2.6, z = st.b.z - 7 - rnd() * 7;
      sp.position.set(x, y, z); sp.userData = { x: x, y: y, s: 3.4 + rnd() * 2.6, ph: rnd() * 6 };
      sp.scale.setScalar(sp.userData.s); sp.visible = false; st.grp.add(sp); st.mist.push(sp);
    }
  }
  function mistTick(now) {
    var calm = U.reduced();
    ST.forEach(function (st) {
      if (!st.mist) return;
      var g = st.grey, on = g > 0.01;
      st.mist.forEach(function (sp) {
        sp.visible = on; if (!on) return;
        var u = sp.userData;
        sp.material.opacity = 0.55 * g * (1 - 0.45 * KEY.f); sp.scale.setScalar(u.s * (1 + (1 - g) * 1.5));   // the key light thins the mist
        if (!calm) { sp.position.x = u.x + Math.sin(now / 3000 + u.ph) * 0.8; sp.position.y = u.y + (1 - g) * 2.2 + Math.sin(now / 2200 + u.ph) * 0.2; }
      });
    });
  }
  function tintSet(t, f) { if (t.u) t.u.value = f; else t.m.color.copy(t.c0).lerp(t.gr, f); }
  function setGrey(st, g) { st.grey = g; st.tint.forEach(function (t) { tintSet(t, g); }); }
  function waveGrey(st, g0, R) { st.tint.forEach(function (t) { tintSet(t, g0 * Math.min(1, Math.max(0, (t.d - R) / 2.2))); }); }
  function restorePlace(st) {
    flipSign(st, true);
    st.sign.updateMatrixWorld(true);
    burst(st.board.getWorldPosition(new T.Vector3()), st.color, 14, 1.1);
    var g0 = st.grey;
    if (U.reduced()) { setGrey(st, 0); return; }
    var c = padCentre(st.k), R1 = st.maxD + 3, root = sceneEl.object3D;
    var wave = new T.Mesh(new T.RingGeometry(0.86, 1, 96), flatMat({ color: st.color, transparent: true, depthWrite: false }));
    wave.rotation.x = -Math.PI / 2; wave.position.set(c.x, 0.06, c.z); root.add(wave);
    var lm = st.lm ? st.lm.getWorldPosition(new T.Vector3()) : null, lmD = lm ? Math.hypot(lm.x - c.x, lm.z - c.z) : 0, boomed = false;
    sweep(260, 1300, 1.1, "sine", 0.11);
    tw(2300, function (p) {
      var R = easeOut(p) * R1;
      waveGrey(st, g0, R); st.grey = g0 * (1 - p);
      wave.scale.setScalar(Math.max(0.01, R)); wave.material.opacity = 0.8 * (1 - p * p);
      if (lm && !boomed && R > lmD) {
        boomed = true; st.party = performance.now() + 2800; sfx("sparkle");
        var top = lm.clone().add(new T.Vector3(0, 3.2, 0));
        burst(top, st.color, 16, 1.6); burst(top, C.accent2, 10, 1.3); burst(top, "#FFFFFF", 8, 1.1);
      }
    }, function () { setGrey(st, 0); root.remove(wave); wave.geometry.dispose(); wave.material.dispose(); });
  }
  function speedGuard(now) {           // a slow device keeps the world, without the shadows and the outlines
    var dt = FX.last ? now - FX.last : 0; FX.last = now;
    if (!(dt > 0 && dt < 400) || !ST.length || document.hidden) return;
    FX.n += 1; if (FX.n <= 60) return;
    FX.t += dt;
    if (FX.n >= 240) { FX.done = true; FX.ms = FX.t / (FX.n - 60); if (FX.ms > 45 && !FX.low) lowFx(); }
  }
  function flash() {
    if (U.reduced()) return;
    var f = U.el("div", "g3-flash"); f.setAttribute("aria-hidden", "true"); stage.appendChild(f);
    setTimeout(function () { f.remove(); }, 700);
  }
  function filmCam(to, dur, done) {     // one camera move at a time during the film
    if (filmTw) { var i = tweens.indexOf(filmTw); if (i >= 0) tweens.splice(i, 1); }
    moveCam(to, dur, 0, done); filmTw = tweens[tweens.length - 1];
  }
  function drain(st) {                  // the name on the sign flies into the cloud; the place turns grey
    st.sign.updateMatrixWorld(true);
    var from = st.board.getWorldPosition(new T.Vector3()), g0 = st.grey;
    burst(from, "#FFFFFF", 10, 1); flipSign(st, false); zapSfx();
    tw(900, function (p) { setGrey(st, g0 + (1 - g0) * easeIO(p)); });
    if (!cloud) return;
    var sp = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: st.color, transparent: true, depthWrite: false }));
    sp.scale.setScalar(0.7); sceneEl.object3D.add(sp);
    var to = cloud.position.clone(), mid = from.clone().lerp(to, 0.5).add(new T.Vector3(0, 2.6, 0));
    tw(820, function (p) {
      var e = easeIO(p);
      sp.position.set(0, 0, 0).addScaledVector(from, (1 - e) * (1 - e)).addScaledVector(mid, 2 * e * (1 - e)).addScaledVector(to, e * e);
      sp.material.rotation = p * 6;
    }, function () { sceneEl.object3D.remove(sp); sp.material.dispose(); burst(to, st.color, 6, 0.6); cloudLaugh(); });
  }
  function steal() {
    if (!cloud) { ST.forEach(function (st, i) { setTimeout(function () { drain(st); }, i * 300); }); return; }
    var c0 = new T.Vector3(0, 8, -34), c1 = new T.Vector3(0, 5.6, -9);
    cloud.visible = true; cloud.position.copy(c0); cloud.scale.setScalar(0.3); cloud.userData.x = 0; cloud.userData.dx = 0;
    tw(1500, function (p) { var e = easeOut(p); cloud.position.lerpVectors(c0, c1, e); cloud.userData.x = cloud.position.x; cloud.scale.setScalar(0.3 + 2.2 * e); }, function () {
      cloud.userData.y = c1.y; flash(); boomSfx(); cloudLaugh();
      ST.forEach(function (st, i) { setTimeout(function () { drain(st); }, 300 + i * 420); });
    });
  }
  function establishPose() { return { p: new T.Vector3(0, 9.5, STEP + 9), pitch: -24 }; }
  function film() {
    G.busy = true; stage.classList.add("g3-far");
    document.body.classList.add("g3-film"); size(); cine(true);
    ST.forEach(function (st) { setGrey(st, 0); setSign(st, true); });
    setCam(U.reduced() ? establishPose() : { p: new T.Vector3(0, 21, STEP + 26), pitch: -6 });   // the film opens in the sky
    setTimeout(function () { if (!settled) titleCard("أبطال الأشكال الخارقون", "أنقذوا أسماء الأبطال"); }, 3000);   // after the chapter card
    if (guide) { guide.visible = true; guide.scale.setScalar(0.82); guide.position.set(0, 0, STEP - 2.2); guide.rotation.y = 0; play(guide.children[0].userData.anim, "wave"); }
    if (cloud) cloud.visible = false;
    var ch = window.Story.data.chapters.path1 || {};
    kindPrompt("القصة", ch.hook || ""); say("");
    var settled = false;
    function settle() {
      if (settled) return; settled = true;
      tweens.length = 0; filmTw = null;
      document.body.classList.remove("g3-film"); size(); cine(false);
      stage.querySelectorAll(".g3-title").forEach(function (t) { t.remove(); });
      ST.forEach(function (st) { setGrey(st, 1); setSign(st, false); });
      if (cloud) { cloud.rotation.z = 0; cloud.userData.dx = 0; cloudAt(0); cloud.visible = true; cloud.scale.setScalar(1); }
      if (guide) { guide.position.set(0, 0, STEP - 2.2); guide.scale.setScalar(0.82); }
      waitGo(0);
    }
    window.Story.chapter("path1", { last: "هيا نمشِ!", onSkip: settle, onLine: function (i) {
      if (U.reduced()) return;
      if (i === 0) filmCam(establishPose(), 4200, function () { filmCam({ p: new T.Vector3(-1.5, 6.5, 1), pitch: -17 }, 6000); });   // crane down, then glide in
      else if (i === 1) { filmCam({ p: new T.Vector3(0, 6.2, 7), pitch: -9 }, 1600); steal(); }
      else if (i === 2) {
        if (cloud) {
          var b = stationBase(0), from = cloud.position.clone(), to = new T.Vector3(b.x + 1.7, 2.55, b.z - 6.2), s0 = cloud.scale.x;
          tw(1800, function (p) { var e = easeIO(p); cloud.position.lerpVectors(from, to, e); cloud.userData.x = cloud.position.x; cloud.userData.y = cloud.position.y; cloud.scale.setScalar(s0 + (1 - s0) * e); });
        }
        filmCam(followPose(new T.Vector3(0, 0, STEP - 2.2)), 2600);
        if (guide) play(guide.children[0].userData.anim, "wave");
      }
    } }).then(settle);
  }

  /* ---------- walking: Captain Circle goes where the pupil taps, or with the arrows ---------- */
  function followPose(p) { return { p: new T.Vector3(p.x, 2.9, p.z + 5.2), pitch: -19 }; }
  function showPad(on) {
    if (!padBox) {
      padBox = U.el("div", "g3-pad"); padBox.setAttribute("role", "group"); padBox.setAttribute("aria-label", "أسهم المشي");
      [["up", "▲", "امشِ إلى الأمام"], ["left", "◀", "امشِ إلى اليسار"], ["right", "▶", "امشِ إلى اليمين"], ["down", "▼", "امشِ إلى الخلف"]].forEach(function (d) {
        var b = U.el("button", "g3-pad-" + d[0], d[1]); b.type = "button"; b.setAttribute("aria-label", d[2]);
        function on(e) { e.preventDefault(); if (WALK) { WALK.keys[d[0]] = true; WALK.to = null; } }
        function off() { if (WALK) WALK.keys[d[0]] = false; }
        b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
        b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); on(e); } });
        b.addEventListener("keyup", function (e) { if (e.key === "Enter" || e.key === " ") off(); });
        b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
        padBox.appendChild(b);
      });
      stage.appendChild(padBox);
      var ARROW = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right" };
      var dirOf = function (e) { return ARROW[e.key] || ARROW[e.code]; };
      window.addEventListener("keydown", function (e) {
        if (!WALK || (e.target && e.target.closest && e.target.closest("input,textarea"))) return;
        if (e.key === "Shift") { WALK.keys.run = true; return; }
        var d = dirOf(e); if (d) { e.preventDefault(); WALK.keys[d] = true; WALK.to = null; WALK.auto = false; GS.unlock(); }
      });
      window.addEventListener("keyup", function (e) { if (!WALK) return; if (e.key === "Shift") WALK.keys.run = false; var d = dirOf(e); if (d) WALK.keys[d] = false; });
      if (GAME) makeJoy();
      // the arrow on the ground that points to the glowing place
      var sh = new T.Shape(); sh.moveTo(0, 0.55); sh.lineTo(0.42, 0); sh.lineTo(0.16, 0); sh.lineTo(0.16, -0.4); sh.lineTo(-0.16, -0.4); sh.lineTo(-0.16, 0); sh.lineTo(-0.42, 0); sh.closePath();
      chevron = new T.Mesh(new T.ShapeGeometry(sh), flatMat({ color: C.accent2, transparent: true, opacity: 0.95, depthWrite: false }));
      chevron.visible = false; sceneEl.object3D.add(chevron);
      mark = new T.Mesh(new T.RingGeometry(0.3, 0.45, 40), flatMat({ color: C.accent, transparent: true, opacity: 0, depthWrite: false }));
      mark.rotation.x = -Math.PI / 2; sceneEl.object3D.add(mark);
    }
    padBox.hidden = !on;
    if (joyBox) { joyBox.hidden = !on; if (!on) joyBox.end(); }
    if (!on && chevron) chevron.visible = false;
  }
  /* the joystick (game mode): drag the knob to walk, to the edge to run */
  function makeJoy() {
    joyBox = U.el("div", "g3-joy"); joyBox.setAttribute("aria-hidden", "true");
    var knob = U.el("div", "g3-joy-k"), tip = U.el("span", "g3-joy-tip", "اركض!");
    joyBox.appendChild(tip); joyBox.appendChild(knob); stage.appendChild(joyBox);
    var pid = null, cx = 0, cy = 0, R = 50;
    function set(e) {
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), m = Math.min(1, d / R), ux = d ? dx / d : 0, uy = d ? dy / d : 0;
      knob.style.transform = "translate(" + (ux * m * R).toFixed(1) + "px," + (uy * m * R).toFixed(1) + "px)";
      var live = m >= 0.12;
      JOY.x = live ? ux * m : 0; JOY.y = live ? uy * m : 0; JOY.run = m > 0.9;
      joyBox.classList.toggle("run", JOY.run);
    }
    function end() { pid = null; JOY.x = 0; JOY.y = 0; JOY.run = false; knob.style.transform = ""; joyBox.classList.remove("on", "run"); }
    joyBox.addEventListener("pointerdown", function (e) {
      e.preventDefault(); pid = e.pointerId;
      try { joyBox.setPointerCapture(pid); } catch (x) { /* ignore */ }
      var r = joyBox.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width / 2 - knob.offsetWidth / 4;
      joyBox.classList.add("on"); if (WALK) { WALK.to = null; WALK.auto = false; }
      set(e); GS.unlock();
    });
    joyBox.addEventListener("pointermove", function (e) { if (e.pointerId === pid) set(e); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { joyBox.addEventListener(ev, function (e) { if (e.pointerId === pid) end(); }); });
    joyBox.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    joyBox.end = end;
  }
  function setFov(f, dt) {     // a running camera opens a little wider; dt null = at once
    if (!sceneEl || !sceneEl.camera) return;
    curFov = dt == null ? f : curFov + (f - curFov) * Math.min(1, dt * 4);
    if (Math.abs(sceneEl.camera.fov - curFov) > 0.01) { sceneEl.camera.fov = curFov; sceneEl.camera.updateProjectionMatrix(); }
  }
  var GROUND = null;
  function walkTap(x, y) {
    var r = sceneEl.canvas.getBoundingClientRect(), pt = new T.Vector3();
    RAY.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), sceneEl.camera);
    GROUND = GROUND || new T.Plane(new T.Vector3(0, 1, 0), 0);
    if (!RAY.ray.intersectPlane(GROUND, pt)) return;
    WALK.to = pt; WALK.to.y = 0; WALK.auto = false;
    mark.position.set(pt.x, 0.03, pt.z); mark.material.opacity = 0.9; mark.scale.setScalar(0.6);
    tw(600, function (p) { mark.scale.setScalar(0.6 + p * 0.9); mark.material.opacity = 0.9 * (1 - p); });
  }
  function walkTick(dt, now) {
    if (!WALK || !guide) return;
    var v = new T.Vector3(), K = WALK.keys, mag = 1, run = !!K.run;
    if (K.up) v.z -= 1; if (K.down) v.z += 1; if (K.left) v.x -= 1; if (K.right) v.x += 1;
    if (v.lengthSq()) v.normalize();
    else if (JOY.x || JOY.y) { v.set(JOY.x, 0, JOY.y); mag = Math.min(1, v.length()); v.normalize(); run = JOY.run; }
    else if (WALK.to) {
      run = false;
      v.subVectors(WALK.to, guide.position); v.y = 0;
      var d = v.length();
      if (d < 0.15) { WALK.to = null; v.set(0, 0, 0); } else v.divideScalar(d);
    }
    var moving = v.lengthSq() > 0;
    if (moving) {
      guide.position.addScaledVector(v, (WALK.auto ? 5.4 : run ? 7.8 : 4.4 * Math.max(0.45, mag)) * dt);
      guide.position.x = Math.max(-13, Math.min(13, guide.position.x));
      guide.position.z = Math.max(-(total - 1) * STEP - 9, Math.min(STEP + 5, guide.position.z));
      var a = Math.max(-0.32, Math.min(0.32, v.x * 0.32)), q = Math.min(1, dt * 8);   // a lean into the walk; a flat hero never turns side-on
      WALK.ang += (a - WALK.ang) * q; guide.rotation.y = WALK.ang;
      guide.rotation.z += (-v.x * (run ? 0.2 : 0.14) - guide.rotation.z) * q;
      // one hop per step; a footstep each time he lands
      WALK.ph = (WALK.ph || 0) + dt * (run ? 15 : 10.5);
      var stepN = Math.floor(WALK.ph / Math.PI);
      guide.position.y = U.reduced() ? 0 : Math.abs(Math.sin(WALK.ph)) * (run ? 0.2 : 0.12);
      if (stepN !== WALK.stepN) { WALK.stepN = stepN; GS.step(run); }
    } else { guide.position.y *= 0.8; guide.rotation.z *= 0.85; WALK.ang *= 0.9; guide.rotation.y = WALK.ang; }
    setFov(moving && run && !U.reduced() ? baseFov() + 7 : baseFov(), dt);
    var tgt = padCentre(WALK.k), dx = tgt.x - guide.position.x, dz = tgt.z - guide.position.z, dist = Math.hypot(dx, dz);
    if (chevron) {
      chevron.visible = dist > 3.2;
      chevron.position.set(guide.position.x + dx / dist * 1.9, 0.03, guide.position.z + dz / dist * 1.9);
      chevron.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz));
      chevron.scale.setScalar(1.5 + (U.reduced() ? 0 : 0.18 * Math.sin(now / 200)));
    }
    if (WALK.follow) { var f = followPose(guide.position), q = 1 - Math.exp(-dt * 5); camObj().position.lerp(f.p, q); }
    if (dist < 2.6) arrive(WALK.k);
  }
  function arrive(k) {
    WALK = null; showPad(false); setFov(baseFov()); goBtn.hidden = true; G.wait = -1;
    var L = LV[k], ga = guide ? guide.children[0].userData.anim : null;
    kindPrompt("وصلت!", "«" + ST[k].name + "»"); say("وصلتَ إلى «" + ST[k].name + "»!", "good"); U.sfx.drop();
    if (guide) {
      burst(guide.position.clone().add(new T.Vector3(0, 0.9, 0)), C.accent2, 12, 0.9);
      tw(380, function (p) { guide.scale.setScalar(Math.max(0.001, 0.82 * (1 - easeIO(p)))); }, function () { guide.visible = false; guide.rotation.set(0, 0, 0); guide.position.y = 0; play(ga, "idle"); });
    }
    function challenge() { hunt(k, function () { toArena(k, function () { begin(k); }); }); }
    moveCam(arenaPose(k), U.reduced() ? 200 : 1500, 0.6, function () { discover(k, learn); });
    function learn() {     // after the discovery, the hero's learn line confirms it, then the challenge applies it
      if (window.Story && L.learn) {
        kindPrompt("تعلّم", L.place || ST[k].name); say("");
        keyOn(ST[k].lm, ST[k]); learnShot(k);       // the learn line is a shot: key light on the landmark the hero talks about, push-in
        window.Story.line(L.learn, { last: ST[k].hunt ? "هيا نبحث!" : "ابدأ التحدي", noSkip: true }).then(function () { learnEnd(); challenge(); });
      } else challenge();
    }
  }
  /* «اكتشفْ!» (explore.js): before the hero speaks, the pupil changes the place's shape with their own hands, watches its
     name and says what they found; the world holds still and the camera stays locked while the card is open */
  function discover(k, next) {
    var cfg = window.Explore && !EXP.done[k] ? (LV[k].explore || window.Explore.cfg("levels", k)) : null;
    if (!cfg) { next(); return; }
    kindPrompt("اكتشفْ", LV[k].place || ST[k].name); say("");
    EXP.on = true;
    window.Explore.open(cfg).then(function () { EXP.on = false; EXP.done[k] = 1; next(); });
  }

  function kindPrompt(kind, prompt) {
    $("l-kind").textContent = kind; $("l-prompt").textContent = prompt;
    var lvl = $("level"); lvl.style.animation = "none"; void lvl.offsetWidth; lvl.style.animation = "";
  }
  function intro() {
    if (window.Story && window.Story.data && (window.Story.data.chapters || {}).path1) { film(); return; }
    G.busy = true; stage.classList.add("g3-far");
    setCam(overviewPose(-1));
    if (cloud) { cloudAt(0); cloud.visible = true; cloud.scale.setScalar(1); }
    if (guide) { guide.visible = true; guide.scale.setScalar(0.82); guide.position.set(0, 0, STEP - 2.2); play(guide.children[0].userData.anim, "wave"); }
    kindPrompt("القصة", "غيمة النسيان خطفت أسماء الأبطال، وخبّأتها في أماكن ساحة التدريب!");
    say("أنا كابتن دائرة. هيا نُعِدِ الأسماء!");
    ST.forEach(function (st) { setGrey(st, 1); setSign(st, false); });
    hud(); growth();
    waitGo(0);
  }
  function waitGo(k) {
    G.wait = k; G.busy = true;
    keysBox.innerHTML = "";
    if (GAME && G.lv < total) hud();   // the HUD shows the stage number while walking too
    kindPrompt("امشِ", "إلى المكان " + U.ar(k + 1) + ": «" + ST[k].name + "»");
    say(!GAME ? "امشِ بكابتن دائرة إلى المكان المضيء: اضغط على الأرض، أو استعمل الأسهم."
      : TOUCH ? "حرّك العصا لتمشي، واسحبها إلى آخرها لتركض. أو اضغط على الأرض."
      : "امشِ بالأسهم أو بالأزرار W A S D، واضغط Shift لتركض. أو اضغط على الأرض.");
    goBtn.textContent = "امشِ تلقائيًا إلى «" + ST[k].name + "» ←";
    goBtn.hidden = false;
    if (guide) { guide.visible = true; play(guide.children[0].userData.anim, "idle"); }
    WALK = { k: k, to: null, keys: {}, follow: false, auto: false, ang: 0 };
    showPad(true);
    stage.classList.add("g3-far");
    moveCam(followPose(guide ? guide.position : padCentre(k)), U.reduced() ? 200 : 1300, 0, function () { if (WALK) WALK.follow = true; });
  }
  function afterLevel(k) {
    dropLooseCards(); targets.forEach(function (t) { t.el.classList.remove("ready"); });
    stage.classList.add("g3-far");
    if (cloud) { cloudAt(k + 1); cloudBack(); }
    if (guide) {
      var pc = padCentre(k);
      guide.position.set(pc.x, 0, pc.z + 2.4); guide.rotation.set(0, 0, 0); guide.visible = true; guide.scale.setScalar(0.001);
      tw(420, function (q) { guide.scale.setScalar(Math.max(0.001, 0.82 * easeBack(q))); });
    }
    waitGo(k + 1);
    say("هربت غيمة النسيان إلى «" + ST[k + 1].name + "». امشِ إليها!");
  }
  /* the glowing place (or «امشِ تلقائيًا»): Captain Circle walks there by himself */
  function travel(k) {
    if (G.wait !== k || !WALK) return;
    WALK.keys = {}; WALK.auto = true; WALK.to = padCentre(k).clone();
    if (U.reduced() && guide) guide.position.copy(padCentre(k));
  }
  function cloudPoof() {
    if (!cloud) return;
    var c = cloud.position.clone(), s0 = cloud.scale.x;
    tw(520, function (p) { cloud.scale.setScalar(s0 * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, p * 1.6))) * (1 - p)); }, function () {
      cloud.visible = false; cloud.scale.setScalar(1);
    });
    setTimeout(function () { burst(c, "#ffffff", 26, 1.7); burst(c, C.accent2, 12, 1.2); }, 360);
  }
  function finale() {
    G.wait = -3; stage.classList.add("g3-far");
    kindPrompt("انتصار!", "طردتَ غيمة النسيان، وعادت الأسماء إلى الأبطال كلهم!");
    say("أحسنت يا بطل!", "good");
    var fog = sceneEl.object3D.fog, f0 = fog ? fog.far : 0;
    var top = { p: new T.Vector3(0, 11, 3), pitch: -38 };
    function beams(on) { G.lap = !on; ST.forEach(function (st) { st.beam.material.color.set(st.color); st.beam.visible = on; }); }
    if (U.reduced()) { beams(true); setCam(top); finish(); return; }
    beams(false); cine(true);      // the beams would stand in front of the heroes during the low flight
    // victory lap: the camera flies low past every station and its heroes jump as it arrives, then rises over the whole HQ
    function cheer(k) {
      allHeroes.forEach(function (t, i) {
        if (t.group.parent !== ST[k].arena) return;
        setTimeout(function () { play(animOf(t), "jump"); burst(heroTop(t), HERO[t.id].color, 12, 1.3); }, i % 4 * 120);
      });
      U.sfx.right();
    }
    function lap(k) {
      if (k >= ST.length) {
        beams(true);
        tw(2400, function (p) { if (fog) fog.far = f0 + (150 - f0) * easeIO(p); });
        moveCam(top, 2600, 0, function () {
          allHeroes.forEach(function (t, i) {
            setTimeout(function () { play(animOf(t), "jump"); burst(heroTop(t), HERO[t.id].color, 10, 1.3); }, i * 160);
          });
          U.confetti(3600); U.sfx.win();
          setTimeout(finish, 900 + allHeroes.length * 160);
        });
        return;
      }
      var b = stationBase(k);
      moveCam({ p: new T.Vector3(b.x, 2.3, b.z + 0.6), pitch: -13 }, k === 0 ? 2200 : 1500, k === 0 ? 3 : 0.8, function () {
        cheer(k);
        setTimeout(function () { lap(k + 1); }, 900);
      });
    }
    lap(0);
  }


  /* ---------- the last battle: each hero needs the two shapes that have its name; every right shape is a hit on the cloud.
     The core of the lesson: the name stays the same whatever the colour, position or size (pp. 148–149 «تأكد» and «تدرب»). ---------- */
  var BOSS = { on: false, rounds: [], r: 0, kind: null, need: 2, got: 0, hp: 0, max: 0, combo: 0, bar: null, base: 1.4 };
  var SNAME = { circle: "دائرة", triangle: "مثلث", square: "مربع", rectangle: "مستطيل" };
  var SNOT = { circle: "دائرةً", triangle: "مثلثًا", square: "مربعًا", rectangle: "مستطيلًا" };
  var DUAL = { circle: "دائرتين", triangle: "مثلثين", square: "مربعين", rectangle: "مستطيلين" };
  var BCOL = [["#F87171", "أحمر"], ["#34D399", "أخضر"], ["#A78BFA", "بنفسجي"], ["#FB923C", "برتقالي"], ["#22D3EE", "سماوي"],
    ["#FACC15", "أصفر"], ["#F472B6", "وردي"], ["#3B82F6", "أزرق"]];
  // the right shapes: same name, other size / position / colour (the message says why it is still the same shape)
  var RIGHT = {
    circle: [{ s: 1, ok: "نعم! هذه دائرة كبيرة." }, { s: 0.5, pose: "صغير", ok: "نعم! هذه دائرة وإن كانت صغيرة." },
      { s: 0.76, ok: "نعم! هذه دائرة، ولونها لا يغيّر اسمها." }],
    triangle: [{ tri: "eq", rot: 180, pose: "مقلوب", ok: "نعم! هذا مثلث وإن كان مقلوبًا." }, { tri: "right", rot: 0, ok: "نعم! وهذا مثلث أيضًا." },
      { tri: "tall", rot: 90, pose: "على جنبه", ok: "نعم! هذا مثلث وإن كان على جنبه." }, { tri: "eq", rot: 0, s: 0.52, pose: "صغير", ok: "نعم! هذا مثلث وإن كان صغيرًا." }],
    square: [{ rot: 45, pose: "مائل", ok: "نعم! هذا مربع وإن كان مائلًا." }, { rot: 0, s: 0.5, pose: "صغير", ok: "نعم! هذا مربع وإن كان صغيرًا." },
      { rot: 0, s: 1, ok: "نعم! هذا مربع كبير." }, { rot: 18, s: 0.76, pose: "مائل قليلًا", ok: "نعم! هذا مربع وإن مال قليلًا." }],
    rectangle: [{ ar: 2.1, rot: 90, pose: "واقف", ok: "نعم! هذا مستطيل وإن كان واقفًا." }, { ar: 1.9, rot: 28, pose: "مائل", ok: "نعم! هذا مستطيل وإن كان مائلًا." },
      { ar: 2.3, rot: 0, s: 0.6, pose: "صغير", ok: "نعم! هذا مستطيل وإن كان صغيرًا." }, { ar: 2.0, rot: 0, s: 1, pose: "نائم", ok: "نعم! هذا مستطيل نائم." }]
  };
  // the look-alike that tests the difference
  var TRICK = { circle: { kind: "square", rot: 0, s: 0.8 }, triangle: { kind: "square", rot: 45, s: 0.8, pose: "مائل" },
    square: { kind: "rectangle", ar: 1.45, rot: 0, s: 0.92 }, rectangle: { kind: "square", rot: 0, s: 0.9 } };
  function heroFor(kind) { return targets.filter(function (t) { return t.id === kind; })[0] || null; }
  function drawFree(g, v, cx, cy, size) {
    var s = size / 2 * (v.s || 0.85), P = null;
    g.save(); g.translate(cx, cy); g.rotate((v.rot || 0) * DEG); g.beginPath();
    if (v.kind === "circle") g.arc(0, 0, s * 0.9, 0, Math.PI * 2);
    else {
      if (v.kind === "square") { var h = s * 0.68; P = [[-h, -h], [h, -h], [h, h], [-h, h]]; }
      else if (v.kind === "rectangle") { var a = s * 0.95 / Math.sqrt(1 + 1 / (v.ar * v.ar)), b = a / v.ar; P = [[-a, -b], [a, -b], [a, b], [-a, b]]; }
      else if (v.tri === "right") { var q = s * 0.66; P = [[-q, -q], [-q, q], [q, q]]; }
      else if (v.tri === "tall") { var R = s * 0.95; P = [[0, -R], [R * 0.48, R * 0.82], [-R * 0.48, R * 0.82]]; }
      else { var E = s * 0.95; P = [[0, -E * 0.9], [E * 0.866, E * 0.6], [-E * 0.866, E * 0.6]]; }
      P.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.closePath();
    }
    g.fillStyle = v.color; g.fill();
    g.lineJoin = "round"; g.lineWidth = 6; g.strokeStyle = "rgba(15,23,42,.38)"; g.stroke();
    g.restore();
  }
  function wrongMsg(v, want) {
    var fem = v.kind === "circle";
    var m = (fem ? "هذه " : "هذا ") + SNAME[v.kind] + (fem ? " وليست " : " وليس ") + SNOT[want] + ".";
    if (want === "rectangle" && v.kind === "square") return m + " المستطيل ممدود مثل الباب.";
    if (want === "square" && v.kind === "rectangle") return m + " هذا ممدود، والمربع ليس ممدودًا.";
    return m + (want === "circle" ? " ابحث عن الدائرة مهما كان لونها أو حجمها." : " ابحث عن ال" + SNAME[want] + " مهما كان لونه أو وضعه.");
  }
  /* sounds of the battle (WebAudio, respects the mute button) */
  var bctx = null;
  function sweep(f0, f1, dur, type, vol) {
    if (U.isMuted && U.isMuted()) return;
    try {
      bctx = bctx || new (window.AudioContext || window.webkitAudioContext)();
      var t = bctx.currentTime, o = bctx.createOscillator(), g = bctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
      o.connect(g); g.connect(bctx.destination); o.start(t); o.stop(t + dur + 0.12);
    } catch (e) { /* no audio */ }
  }
  function zapSfx() { sweep(380, 1500, 0.3, "triangle", 0.12); }
  function boomSfx() { sweep(240, 50, 0.45, "sawtooth", 0.07); }
  function camShake(ms, amp) {
    if (U.reduced()) return;
    var from = camPose();
    tw(ms, function (p) { var o = camObj(); o.position.x = from.p.x + Math.sin(p * 46) * amp * (1 - p); o.position.y = from.p.y + Math.cos(p * 38) * amp * 0.6 * (1 - p); },
      function () { setCam(from); });
  }
  function cloudLaugh() {
    if (!cloud) return;
    tw(760, function (q) { cloud.rotation.z = Math.sin(q * Math.PI * 6) * 0.12 * (1 - q); cloud.position.y = cloud.userData.y + Math.abs(Math.sin(q * Math.PI * 3)) * 0.16; },
      function () { cloud.rotation.z = 0; cloud.position.y = cloud.userData.y; });
  }
  function hpBar(make) {
    if (make) {
      if (BOSS.bar) BOSS.bar.remove();
      var box = U.el("div", "g3-boss"); box.setAttribute("role", "status");
      box.appendChild(U.el("b", "", "غيمة النسيان"));
      var segs = U.el("div", "g3-hp"); segs.setAttribute("aria-hidden", "true");
      for (var i = 0; i < BOSS.max; i++) segs.appendChild(U.el("i", ""));
      box.appendChild(segs); box.appendChild(U.el("span", "g3-hp-n"));
      var pr = $("l-prompt"); pr.parentNode.insertBefore(box, pr); BOSS.bar = box; size();   // beside the round pill: the cloud stays in sight
    }
    if (!BOSS.bar) return;
    var is = BOSS.bar.querySelectorAll(".g3-hp i");
    for (var k = 0; k < is.length; k++) is[k].classList.toggle("gone", k >= BOSS.hp);
    BOSS.bar.querySelector(".g3-hp-n").textContent = U.ar(BOSS.hp) + "/" + U.ar(BOSS.max);
    BOSS.bar.setAttribute("aria-label", "قوة غيمة النسيان: " + U.ar(BOSS.hp) + " من " + U.ar(BOSS.max));
    BOSS.bar.classList.remove("hit"); void BOSS.bar.offsetWidth; if (!make) BOSS.bar.classList.add("hit");
  }
  function boss() {
    BOSS.on = true; BOSS.r = 0; BOSS.combo = 0; GS.battle(true);
    BOSS.rounds = U.shuffle(["circle", "triangle", "square", "rectangle"]).filter(function (k) { return heroFor(k); });
    BOSS.max = BOSS.hp = BOSS.rounds.length * BOSS.need;
    G.wait = -4; G.busy = true; G.sel = null;
    dropLooseCards(); cards = [];
    targets.forEach(function (t) { t.el.classList.remove("ready"); });
    $("h-level").textContent = "المعركة الأخيرة";
    kindPrompt("المعركة الأخيرة", "غيمة النسيان غضبت! أعطِ كل بطل الأشكال التي لها اسمه، فتضربها قوّته.");
    say("كل شكل صحيح ضربة على الغيمة!", "good");
    hpBar(true);
    if (cloud) {   // the cloud comes to the middle, big, above the heroes
      var b = stationBase(G.lv), fx = cloud.userData.x, fy = cloud.position.y, fz = cloud.position.z, s0 = cloud.scale.x;
      cloud.visible = true; cloud.userData.dx = 0;
      tw(1300, function (p) {
        var e = easeIO(p);
        cloud.userData.x = fx + (b.x - fx) * e; cloud.userData.y = fy + (2.3 - fy) * e;
        cloud.position.y = cloud.userData.y; cloud.position.z = fz + (b.z - 5.6 - fz) * e;
        cloud.scale.setScalar(s0 + (BOSS.base - s0) * easeBack(p));
      }, function () { boomSfx(); camShake(650, 0.05); cloudLaugh(); });
    }
    setTimeout(bossRound, U.reduced() ? 300 : 2150);   // after the shake: the rounds start under a still camera
  }
  function bossRound() {
    cards.forEach(function (c) { if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.tex.dispose(); });
    cards = [];
    if (BOSS.r >= BOSS.rounds.length) { bossWin(); return; }
    var kind = BOSS.rounds[BOSS.r], t = heroFor(kind);
    BOSS.kind = kind; BOSS.got = 0;
    kindPrompt("جولة " + U.ar(BOSS.r + 1) + " من " + U.ar(BOSS.rounds.length),
      HERO[kind].name + " يحتاج قوّته: اضغط على " + DUAL[kind] + "، مهما كان لونهما أو وضعهما!");
    say("انظر إلى الشكل نفسه، لا إلى لونه أو مكانه.");
    targets.forEach(function (x) { x.el.classList.toggle("ready", x === t); });
    if (t) { play(animOf(t), "wave", 1600); burst(heroTop(t), HERO[kind].color, 8, 0.8); }
    // five shapes: two with this name, the look-alike, and two others
    var rights = U.shuffle(RIGHT[kind].slice()).slice(0, 2).map(function (v) { return Object.assign({ kind: kind }, v); });
    var wrong = [Object.assign({}, TRICK[kind])];
    U.shuffle(["circle", "triangle", "square", "rectangle"].filter(function (k) { return k !== kind && k !== TRICK[kind].kind; })).forEach(function (k) {
      wrong.push(Object.assign({ kind: k }, U.shuffle(RIGHT[k].slice())[0]));
    });
    var cols = U.shuffle(BCOL.slice());
    U.shuffle(rights.concat(wrong.slice(0, 3))).forEach(function (v, i) {
      v.color = cols[i % cols.length][0]; v.cname = "شكل " + cols[i % cols.length][1];
      cards.push(makeCard({ free: v, label: "" }, i));
    });
    size(); layoutCards(); sfx("pop");
    cards.forEach(function (c, j) {
      var y1 = c.base.y; c.mesh.position.y = y1 - 0.5; c.mesh.scale.setScalar(0.001); c.state = "enter";
      tw(420 + j * 80, function (p) { var e = easeBack(p); c.mesh.position.y = y1 - 0.5 * (1 - e); c.mesh.scale.setScalar(Math.max(0.001, c.s * e)); },
        function () { c.state = "pool"; c.mesh.position.y = c.base.y; c.mesh.scale.setScalar(c.s); });
    });
    G.busy = false; keys();
  }
  function bossTap(c) {
    if (G.busy || c.state !== "pool") return;
    var v = c.item.free, t = heroFor(BOSS.kind);
    if (v.kind !== BOSS.kind) {
      G.miss += 1; BOSS.combo = 0; U.sfx.wrong(); say(wrongMsg(v, BOSS.kind), "bad");
      look(c, "bad", 900); shake(c.mesh); cloudLaugh();
      return;
    }
    BOSS.got += 1; BOSS.combo += 1;
    var done = BOSS.got >= BOSS.need;
    if (done) G.busy = true;
    look(c, "ok"); U.sfx.right(); say(v.ok + (BOSS.combo >= 3 ? " 🔥 " + U.ar(BOSS.combo) + " متتالية!" : ""), "good");
    if (done) cards.forEach(function (x) {
      if (x.state !== "pool" || x === c) return;
      x.state = "spent"; var s0 = x.mesh.scale.x;
      tw(320, function (p) { x.mesh.scale.setScalar(Math.max(0.001, s0 * (1 - p))); });
    });
    keys();
    fly(c, t.group, new T.Vector3(0, HERO_H * 0.55, 0.25), 0.05, function () {
      t.group.remove(c.mesh); c.mesh.visible = false;
      play(animOf(t), "jump");
      zap(t, function () {
        if (!done) return;
        BOSS.r += 1;
        setTimeout(bossRound, BOSS.hp > 0 ? 650 : 250);
      });
    });
  }
  /* the hero's power: a star in its colour flies to the cloud, with a trail */
  function zap(t, then) {
    var root = sceneEl.object3D, color = HERO[t.id].color;
    zapSfx();
    if (U.reduced() || !starTex || !cloud) { cloudHit(color); if (then) then(); return; }
    var from = heroTop(t), to = cloud.position.clone(), mid = from.clone().lerp(to, 0.5); mid.y += 1.2;
    var mat = new T.SpriteMaterial({ map: starTex, color: new T.Color(color), transparent: true, depthWrite: false });
    mat.toneMapped = false;
    var tmat = mat.clone(); tmat.opacity = 0.8;
    var ball = new T.Sprite(mat); ball.scale.setScalar(0.6); ball.renderOrder = 6; root.add(ball);
    tw(640, function (p) {
      var e = p * p * (3 - 2 * p);
      ball.position.set(0, 0, 0).addScaledVector(from, (1 - e) * (1 - e)).addScaledVector(mid, 2 * e * (1 - e)).addScaledVector(to, e * e);
      mat.rotation = p * 9; ball.scale.setScalar(0.55 + 0.2 * Math.sin(p * Math.PI * 6));
      if (Math.random() < 0.75) {
        var sp = new T.Sprite(tmat); sp.position.copy(ball.position); sp.scale.setScalar(0.3); root.add(sp);
        tw(420, function (q) { sp.scale.setScalar(Math.max(0.001, 0.3 * (1 - q))); }, function () { root.remove(sp); });
      }
    }, function () {
      root.remove(ball); mat.dispose(); setTimeout(function () { tmat.dispose(); }, 500);
      cloudHit(color); if (then) then();
    });
  }
  function cloudHit(color) {
    BOSS.hp = Math.max(0, BOSS.hp - 1); hpBar(false);
    boomSfx();
    if (!cloud) return;
    var c = cloud.position.clone();
    burst(c, color, 18, 1.5); burst(c, "#FFFFFF", 8, 1.0);
    if (BOSS.hp === 0) return;
    var s0 = cloud.scale.x, s1 = BOSS.base * (0.55 + 0.45 * BOSS.hp / BOSS.max);
    tw(560, function (q) {
      cloud.userData.dx = Math.sin(q * Math.PI * 5) * 0.3 * (1 - q);
      cloud.rotation.z = Math.sin(q * Math.PI * 4) * 0.14 * (1 - q);
      cloud.scale.setScalar(Math.max(0.001, s0 + (s1 - s0) * q - Math.sin(Math.PI * q) * 0.2 * s1));
    }, function () { cloud.userData.dx = 0; cloud.rotation.z = 0; cloud.scale.setScalar(s1); });
  }
  function bossWin() {
    G.busy = true; BOSS.on = false; keysBox.innerHTML = ""; GS.battle(false);
    targets.forEach(function (x) { x.el.classList.remove("ready"); });
    kindPrompt("انتصار!", "هزمتَ غيمة النسيان بقوّة الأشكال!");
    say("اسم الشكل لا يتغيّر مهما تغيّر لونه أو وضعه أو حجمه!", "good");
    if (BOSS.bar) { var bar = BOSS.bar; BOSS.bar = null; bar.classList.add("won"); setTimeout(function () { bar.remove(); }, 900); }
    if (cloud) { cloud.userData.dx = 0; cloud.rotation.z = 0; }
    cloudPoof(); camShake(700, 0.07); U.confetti(2600); U.sfx.win();
    targets.forEach(function (t, i) { celebrate(t, 350 + i * 160); });
    setTimeout(finale, U.reduced() ? 600 : 2800);
  }

  /* ---------- game sound (game mode): a music loop, the sounds of each place and footsteps — made in the browser, no files.
     Music: C G Am F | C G F G at 104 bpm (128 in the battle): plucked chords, a soft bass, a bell tune (rests every other
     time through its first half), a light kick, shaker and clap. Places: a soft wind everywhere; birds where the colour is
     back; water near the harbour. Muted with the site's sound button; the music goes down while a hero speaks. ---------- */
  var GS = (function () {
    var ctx = null, out = null, mus = null, amb = null, sfx = null, an = null, buf = null, timer = null;
    var on = false, nextT = 0, e8 = 0, bpm = 104, fight = false, water = null, lastAmb = 0, birdAt = 0, MUSV = 0.3, duck = 1;
    var CH = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50], [41, 45, 48], [43, 47, 50]];
    var MEL = [[0, 76, 1], [1, 79, 1], [2, 81, 0.5], [2.5, 79, 0.5], [3, 76, 1], [4, 74, 1], [5, 79, 1], [6, 71, 1.5], [7.5, 74, 0.5],
      [8, 72, 1], [9, 76, 1], [10, 81, 1], [11, 79, 1], [12, 81, 1.5], [13.5, 79, 0.5], [14, 77, 1], [15, 76, 1],
      [16, 76, 0.5], [16.5, 79, 0.5], [17, 84, 1], [18, 79, 1], [19, 76, 1], [20, 74, 1], [21, 71, 0.5], [21.5, 74, 0.5], [22, 79, 2],
      [24, 81, 1], [25, 79, 1], [26, 77, 1], [27, 81, 1], [28, 79, 1], [29, 77, 0.5], [29.5, 76, 0.5], [30, 74, 1], [31, 71, 1]];
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function tone(type, f, t, a, peak, dur, dest) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
      o.connect(g); g.connect(dest || mus); o.start(t); o.stop(t + a + dur + 0.05);
    }
    function noise() {
      if (!buf) { var n = ctx.sampleRate * 2, d; buf = ctx.createBuffer(1, n, ctx.sampleRate); d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
      var s = ctx.createBufferSource(); s.buffer = buf; return s;
    }
    function hiss(t, type, f, q, peak, dur, dest) {
      var s = noise(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      b.type = type; b.frequency.value = f; b.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.004 + dur);
      s.connect(b); b.connect(g); g.connect(dest || mus); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    }
    function kick(t, peak) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(mus); o.start(t); o.stop(t + 0.22);
    }
    function bell(m, t, d) { var f = hz(m); tone("sine", f, t, 0.006, 0.17, 0.3 + d * 0.45); tone("sine", f * 2, t, 0.004, 0.04, 0.16); tone("triangle", f, t, 0.004, 0.035, 0.07); }
    function eighth(e, t, spb) {
      var pos = (e % 64) / 2, bar = Math.floor(pos / 4), inBar = pos % 4, ch = CH[bar], lp = Math.floor(e / 64);
      tone("triangle", hz(ch[[0, 1, 2, 1, 2, 1, 2, 1][e % 8]] + 12), t, 0.005, 0.055, 0.2);
      if (inBar === 0 || inBar === 2 || inBar === 3.5) {
        var bn = inBar === 2 ? (ch[2] - 12 >= 40 ? ch[2] - 12 : ch[2]) : ch[0], bd = inBar === 0 ? 1.2 : inBar === 2 ? 0.9 : 0.4;
        tone("triangle", hz(bn), t, 0.01, 0.2, bd * spb); tone("sine", hz(bn + 12), t, 0.01, 0.05, bd * spb * 0.8);
      }
      if (inBar === 0 || inBar === 2 || (fight && inBar % 1 === 0)) kick(t, fight ? 0.3 : 0.22);
      if (pos % 1 === 0.5 || fight) hiss(t, "highpass", 7000, 0.7, fight ? 0.05 : 0.035, 0.04);
      if (inBar === 1 || inBar === 3) hiss(t, "bandpass", 1700, 0.8, 0.07, 0.11);
      if (lp % 2 === 1 && pos < 16 && !fight) return;
      for (var i = 0; i < MEL.length; i++) if (MEL[i][0] === pos) bell(MEL[i][1] - (fight ? 12 : 0), t, MEL[i][2] * spb);
    }
    function pump() {
      if (!ctx) return;
      if (ctx.state !== "running") { nextT = ctx.currentTime + 0.1; return; }
      var spb = 60 / bpm;
      if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
      while (nextT < ctx.currentTime + 0.3) { eighth(e8, nextT, spb); e8++; nextT += spb / 2; }
    }
    function ambInit() {
      var s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      s.loop = true; f.type = "lowpass"; f.frequency.value = 380; g.gain.value = 0.35;
      l.frequency.value = 0.07; lg.gain.value = 0.2; l.connect(lg); lg.connect(g.gain); l.start();
      s.connect(f); f.connect(g); g.connect(amb); s.start();
      var s2 = noise(), f2 = ctx.createBiquadFilter(), wave = ctx.createGain(), w2 = ctx.createGain(), l2 = ctx.createOscillator(), l2g = ctx.createGain();
      s2.loop = true; f2.type = "lowpass"; f2.frequency.value = 700; wave.gain.value = 0.55; w2.gain.value = 0;
      l2.frequency.value = 0.13; l2g.gain.value = 0.45; l2.connect(l2g); l2g.connect(wave.gain); l2.start();
      s2.connect(f2); f2.connect(wave); wave.connect(w2); w2.connect(amb); s2.start();
      water = w2;
    }
    function chirp(level) {
      var t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 3), f0 = 2600 + Math.random() * 1400, dest = amb;
      if (ctx.createStereoPanner) { var pn = ctx.createStereoPanner(); pn.pan.value = Math.random() * 1.6 - 0.8; pn.connect(amb); dest = pn; }
      for (var i = 0; i < n; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain(), ti = t + i * 0.11;
        o.type = "sine"; o.frequency.setValueAtTime(f0, ti); o.frequency.exponentialRampToValueAtTime(f0 * 1.45, ti + 0.06);
        g.gain.setValueAtTime(0.0001, ti); g.gain.exponentialRampToValueAtTime(0.09 * level, ti + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.08);
        o.connect(g); g.connect(dest); o.start(ti); o.stop(ti + 0.1);
      }
    }
    function unlock() {
      if (!GAME) return;
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          out = ctx.createGain(); out.connect(ctx.destination);
          an = ctx.createAnalyser(); an.fftSize = 2048; out.connect(an);
          mus = ctx.createGain(); mus.gain.value = 0; mus.connect(out);
          amb = ctx.createGain(); amb.gain.value = 0; amb.connect(out);
          sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(out);
          document.addEventListener("visibilitychange", function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!U.isMuted()) ctx.resume(); });
        }
        if (ctx.state === "suspended" && !U.isMuted()) ctx.resume();
        if (!on) {
          on = true; ambInit(); e8 = 0; nextT = ctx.currentTime + 0.2;
          mus.gain.setTargetAtTime(MUSV, ctx.currentTime, 1.2); amb.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
          timer = setInterval(pump, 50);
        }
      } catch (e) { ctx = null; }
    }
    function tick(now) {
      if (!ctx) return;
      var m = U.isMuted();
      if (m) { if (ctx.state === "running") ctx.suspend(); return; }
      if (ctx.state === "suspended" && !document.hidden) ctx.resume();
      // voice on top: the music follows the kit's level (1 · 0.4 ≈ −8 dB under any voice · near-silence before a name);
      // the story card on screen ducks it as well. Quick to duck, slow to come back.
      var lv = KIT && KIT.musicLevel ? KIT.musicLevel() : (window.speechSynthesis && speechSynthesis.speaking ? 0.4 : 1);
      if (document.querySelector(".sy-bar")) lv = Math.min(lv, 0.5);
      if (lv !== duck) {
        mus.gain.setTargetAtTime(MUSV * lv, ctx.currentTime, lv < duck ? 0.05 : 0.35);
        amb.gain.setTargetAtTime(lv < 1 ? 0.36 : 0.5, ctx.currentTime, lv < duck ? 0.08 : 0.5);
        duck = lv;
      }
      if (now - lastAmb < 200) return;
      lastAmb = now;
      var c = camObj().position, wv = 0, bird = 0.12;
      ST.forEach(function (st) {   // a grey place is frozen and silent; its life comes back with its colour
        if (!st.b) return;
        var life = 1 - (st.grey || 0), lx = st.b.x + (st.k % 2 ? 5.6 : -5.6), lz = st.b.z - 11.5;
        var near = Math.max(0, 1 - Math.hypot(lx - c.x, lz - c.z) / 24);
        if (st.kind === "port") wv = Math.max(wv, near * life);
        bird = Math.max(bird, Math.max(0, 1 - Math.hypot(st.b.x - c.x, st.b.z - c.z) / 26) * life);
      });
      if (water) water.gain.setTargetAtTime(0.9 * wv, ctx.currentTime, 0.8);
      if (now > birdAt) { if (Math.random() < bird) chirp(0.6 + 0.4 * bird); birdAt = now + 700 + Math.random() * 2400; }
    }
    function step(run) {
      if (!ctx || ctx.state !== "running") return;
      var t = ctx.currentTime;
      hiss(t, "bandpass", 700 + Math.random() * 600, 1.1, run ? 0.5 : 0.34, 0.06, sfx);
      tone("sine", 110 + Math.random() * 30, t, 0.003, run ? 0.22 : 0.14, 0.06, sfx);
    }
    function level() {   // test hook: loudness of the mix now (dBFS, RMS of the last 2048 samples)
      if (!an) return null;
      var d = new Float32Array(an.fftSize), s = 0; an.getFloatTimeDomainData(d);
      for (var i = 0; i < d.length; i++) s += d[i] * d[i];
      return Math.round(10 * Math.log10(s / d.length + 1e-12) * 10) / 10;
    }
    function stop() { on = false; if (timer) clearInterval(timer); timer = null; if (ctx) try { ctx.close(); } catch (e) { /* ignore */ } ctx = null; water = null; }
    return { unlock: unlock, tick: tick, step: step, stop: stop, level: level,
      battle: function (b) { fight = !!b; bpm = b ? 128 : 104; },
      state: function () { return ctx ? { state: ctx.state, bpm: bpm, fight: fight, water: water ? +water.gain.value.toFixed(2) : null, music: +mus.gain.value.toFixed(2), duck: duck } : null; } };
  })();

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
    if (BOSS.on) {
      cards.forEach(function (c, i) {
        if (c.state !== "pool") return;
        var v = c.item.free, b = U.el("button", "", "الشكل " + U.ar(i + 1) + ": " + v.cname + (v.pose ? "، " + v.pose : "")); b.type = "button";
        b.addEventListener("click", function () { tapCard(c); });
        keysBox.appendChild(b);
      });
      if (had && keysBox.firstChild) keysBox.firstChild.focus();
      return;
    }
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
    dropLooseCards();
    targets.forEach(function (t) { t.el.remove(); });   // the heroes stay at their station, with the cards they got
    cards = []; targets = []; slots = []; picks = [];
    G.sel = null;
  }
  /* cards still floating in front of the camera go away; cards given to a hero or a stand stay with it */
  function dropLooseCards() {
    var cam = camObj();
    cards.forEach(function (c) { if (c.mesh.parent === cam) { cam.remove(c.mesh); c.tex.dispose(); } });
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
    stage.classList.remove("g3-far");
    if (cloud && !cloud.visible) { cloudAt(k); cloudBack(); }
    hud(); growth(); keys();
    size(); layout();
    // cards come in from below (one soft pop: something appears); then they stay still while the pupil reads them
    sfx("pop");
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
  function celebrateSmall(t) {   // a right answer: a fast, snappy cheer (≤ 1.2 s), then the hero holds still again
    burst(heroTop(t), HERO[t.id].color, 7, 0.7);
    var a = animOf(t);
    if (a && a.act.cheer ? play(a, "cheer", 1000) : play(a, "wave", 1200)) return;
    hop(t, 0.16, 520);
  }

  function tapCard(c) {
    if (BOSS.on) { bossTap(c); return; }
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
    if (BOSS.on) return;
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
    shockwave(ST[G.lv], C.accent2);
    restorePlace(ST[G.lv]);
    var last = G.lv === total - 1;
    if (!last && !U.reduced()) heroShot(ST[G.lv]);
    if (last) cloudLaugh(); else cloudAway();      // the last level: the cloud does not flee, it fights (the battle)
    if (st === 3) U.confetti(1600);
    setTimeout(last ? boss : dialog, U.reduced() ? 400 : 1900);
  }
  function dialog() {
    var L = LV[G.lv], st = G.stars[G.lv];
    var ov = U.el("div", "overlay"), dlg = U.el("div", "dialog");
    dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "lv-done");
    var h = U.el("h2", "", "أنهيت المرحلة " + U.ar(G.lv + 1) + "!"); h.id = "lv-done";
    var stars = U.el("div", "stars"); stars.setAttribute("aria-label", st + " نجوم من 3");
    for (var k = 0; k < 3; k++) stars.appendChild(U.el("span", k < st ? "on" : "", "⭐"));
    var btn = U.el("button", "btn block", "تابع الرحلة ←"); btn.type = "button";
    dlg.appendChild(stars); dlg.appendChild(h); dlg.appendChild(U.el("p", "", L.win || "أحسنت!")); dlg.appendChild(btn);
    ov.appendChild(dlg); document.body.appendChild(ov);
    btn.focus();
    btn.addEventListener("click", function () { ov.remove(); afterLevel(G.lv); });
  }
  function finish() {
    if (window.Story && !G.told) { G.told = true; window.Story.outro("path1", { last: "حسنًا" }).then(finish); return; }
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
    again.addEventListener("click", function () { window.location.reload(); });
    Array.prototype.forEach.call($("h-dots").children, function (d) { d.className = "done"; });
  }

  // for testing in the browser console (like window.GAME in game.js)
  window.GAME3D = {
    state: G, cards: function () { return cards; }, targets: function () { return targets; },
    tapCard: function (k) { tapCard(cards[k]); }, tapTarget: function (k) { tapTarget(targets[k]); },
    walk: function () { return WALK ? { k: WALK.k, x: guide.position.x, z: guide.position.z } : null; },
    walkTo: function () { if (WALK) travel(WALK.k); },
    places: function () { return ST.map(function (st) { return { name: st.name, grey: st.grey }; }); },
    hunt: function () { return HUNT ? { k: HUNT.k, n: HUNT.n, need: HUNT.need } : null; },
    huntTargets: function (k) { return (ST[k] && ST[k].hunt || []).map(function (t) { return { kind: t.kind, ok: t.ok, found: t.found }; }); },
    huntTap: function (k, i) { var t = ST[k] && ST[k].hunt && ST[k].hunt[i]; if (t) huntPick(t); },
    huntScreen: function (k) {
      var cam = sceneEl.camera, v = new T.Vector3();
      return (ST[k] && ST[k].hunt || []).map(function (t) { t.g.getWorldPosition(v); v.project(cam); return [+v.x.toFixed(2), +v.y.toFixed(2), t.kind]; });
    },
    view: function (k, kind) {   // test hook: a still view of a place's town for screenshots
      var b = stationBase(k), sd = k % 2 ? 1 : -1;
      setCam(kind === "hunt" ? huntPose(k) : { p: new T.Vector3(b.x - sd * 1.5, 5.2, b.z + 4.5), pitch: -17, yaw: -sd * 38 });
    },
    town: function () { return { ok: TOWN.ok, models: Object.keys(TOWN.m).length }; },
    learn: function (k) { if (k == null) { learnEnd(); return; } setCam(arenaPose(k)); keyOn(ST[k].lm, ST[k]); learnShot(k); },   // test hook: a learn shot
    key: function () { return { on: !!KEY.obj, f: +KEY.f.toFixed(2), c: KEY.c ? KEY.c.toArray().map(function (v) { return +v.toFixed(2); }) : null }; },
    sound: function () { return { mix: GS.level(), info: GS.state() }; },
    joy: function (x, y) { JOY.x = x; JOY.y = y; JOY.run = Math.hypot(x, y) > 0.9; },
    fx: function () { return { low: FX.low, ms: FX.ms || null, frames: FX.n, shadows: !!(SUN && SUN.castShadow), calls: sceneEl && sceneEl.renderer ? sceneEl.renderer.info.render.calls : null }; },
    boss: function () { return { on: BOSS.on, kind: BOSS.kind, round: BOSS.r, hp: BOSS.hp, max: BOSS.max, cards: cards.map(function (c) { return c.state === "pool" && c.item.free ? c.item.free.kind : null; }) }; },
    screenOf: function (k) { var c = cards[k]; return c ? (function () { var cv = sceneEl.canvas.getBoundingClientRect(), p = toScreen(c.mesh, 0); return { x: cv.left + p.x, y: cv.top + p.y }; })() : null; }
  };
})();
