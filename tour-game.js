/* tour-game.js : the 360 tour of path 2 («مقرّ الأبطال») as a game, like the path-1 world. Loaded after tour-heroes.js.
   Game mode is the default; ?page=1 keeps the old look; ?flat=1 (or no WebGL) = the station cards, as before.
   - title screen: sky and hills, the team, the game's name, a big «العب» (asks for full screen and starts the sound),
     «كيف ألعب؟» opens the steps.
   - HUD over the world: the stations pill, sound and full-screen buttons; the dock of stations is a game bar.
   - look to open: a sight sits in the middle of the screen. Look at a lit station (turn the phone or drag) and its ring
     fills, then the station opens. A tap on a station or on its chip opens it at once.
   - answer inside the world: the question (and its voice) sits at the top; the answers float as 3D cards in front of the
     station. Tap the right card: it flies into the station and the colours come back. A wrong card shakes, turns grey,
     and the feedback says why. The tour's own dialog still does the work underneath (its buttons are pressed for the
     pupil), so scoring, voice, feedback, colours, heroes and the finish do not change; the buttons stay reachable
     with the keyboard (Tab shows them).
   - sound made in the browser (Web Audio, no files): the HQ's own music loop, wind, birds that grow with every station
     put back in colour, the sight's ticks. Follows the mute button; the music ducks under every voice (FILM.musicLevel).
   - «studio film» pass (DIRECTION.md): a key light on the real thing each station asks about; one short move frames
     the station, then a locked view while the pupil reads and answers; the cards hold still; the right card winds up,
     flies on an arc (whoosh) and lands in the badge (squash, thud, sparkle), then the colour comes back as a wave and the
     view pushes in slowly. Reduced motion: cuts and fades only. Flight / landing / pop sounds are film.js's.
   Copied into site/ by tools/site_post.py (project-local; the skill's tour360.js/css are not changed). */
(function () {
  "use strict";
  var U = window.UI, TOUR = window.TOUR;
  if (!U || !TOUR) return;
  var $ = U.$, C = U.C, ID = (U.data && U.data.identity) || {};
  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }
  if (U.param("flat") === "1" || U.param("page") === "1" || !webgl()) return;
  var TOUCH = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var HEAD = '"' + ((ID.fonts && ID.fonts.heading) || "IBM Plex Sans Arabic") + '", "Segoe UI", Tahoma, sans-serif';
  var EYE = 1.6, LET = ["أ", "ب", "ج", "د"], FILL = 1.3;
  var body = document.body;
  function calm() { return U.reduced(); }

  /* ---------- title screen ---------- */
  body.classList.add("tg", "tg-ts");
  var intro = $("intro"), dlg = intro.querySelector(".dialog"), go = $("go");
  var team = document.createElement("img"); team.className = "tg-team"; team.alt = ""; team.src = "img/heroes/team.webp";
  team.onerror = function () { team.remove(); };
  dlg.insertBefore(team, dlg.firstChild);
  dlg.insertBefore(U.el("p", "tg-brand", ID.book_title || "أبطال الأشكال الخارقون"), team.nextSibling);
  var how = $("i-how"); how.innerHTML = "";
  [TOUCH ? "التفت حولك: حرّك الجوال، أو اسحب الشاشة." : "التفت حولك: اسحب الشاشة بالفأرة.",
   "وجّه الدائرة التي في وسط الشاشة إلى المحطة المضيئة حتى تمتلئ، أو اضغط عليها.",
   "اسمع سؤال البطل، ثم اضغط على البطاقة الصحيحة التي أمامك فتطير إلى المحطة.",
   "أعد الألوان إلى المحطات الست، وجِد المربعات اللامعة في المهمة السرّية."]
    .forEach(function (t) { how.appendChild(U.el("li", "", t)); });
  go.innerHTML = '<span class="tg-play" aria-hidden="true">▶</span> العب';
  var howBtn = U.el("button", "btn block ghost tg-howbtn", "كيف ألعب؟"); howBtn.type = "button";
  howBtn.setAttribute("aria-expanded", "false"); howBtn.setAttribute("aria-controls", "i-how");
  howBtn.addEventListener("click", function () {
    var open = !body.classList.contains("tg-how");
    body.classList.toggle("tg-how", open); howBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  go.parentNode.insertBefore(howBtn, go.nextSibling);
  go.parentNode.insertBefore(how, howBtn.nextSibling);
  var flatBtn = U.el("button", "btn block ghost tg-flatlink", "العب بالبطاقات المسطّحة"); flatBtn.type = "button";
  flatBtn.addEventListener("click", function () { var q = new URLSearchParams(location.search); q.set("flat", "1"); location.search = q.toString(); });
  go.parentNode.appendChild(flatBtn);
  var ld = $("loading");
  if (ld) { var li = document.createElement("img"); li.className = "tg-team"; li.alt = ""; li.src = "img/heroes/team.webp"; ld.insertBefore(li, ld.firstChild); }
  go.addEventListener("click", function () { fullOn(); GS.unlock(); body.classList.remove("tg-ts", "tg-how"); });

  /* full screen (the page already fills the window when the browser refuses) */
  function fullOn() {
    var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
    try { var r = f.call(d, { navigationUI: "hide" }); if (r && r.catch) r.catch(function () {}); } catch (e) { /* ignore */ }
  }
  var mute = $("mute");
  if (mute && (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
    var fb = U.el("button", "icon-btn tg-fs"); fb.type = "button"; fb.setAttribute("aria-label", "ملء الشاشة");
    fb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    fb.addEventListener("click", function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else fullOn();
    });
    mute.parentNode.insertBefore(fb, mute);
  }
  var hint = $("hint");
  if (hint) hint.textContent = TOUCH ? "حرّك الجوال، ووجّه الدائرة إلى المحطة المضيئة حتى تمتلئ." : "اسحب الشاشة لتلتفت، ووجّه الدائرة إلى المحطة المضيئة، أو اضغط عليها.";
  // the 3D scene failed and the tour fell back to cards: no game look
  new MutationObserver(function () { if (body.classList.contains("is-flat")) { body.classList.remove("tg", "tg-ts", "tg-how", "tg-open"); GS.stop(); } })
    .observe(body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- the world ---------- */
  var sc = null, T = null, sight = null, ring = null, fillP = 0, fillK = -1, coolUntil = 0, ptrDown = false, last = 0;
  var cards = [], RAY = null, V = null;
  var t = setInterval(function () {
    var s = document.querySelector("a-scene");
    if (s && s.hasLoaded && document.querySelector("[station-badge]") && s.camera) { clearInterval(t); ready(s); }
  }, 300);

  function ready(s) {
    sc = s; T = AFRAME.THREE; RAY = new T.Raycaster(); V = new T.Vector3();
    sight = U.el("div", "tg-sight"); sight.setAttribute("aria-hidden", "true");
    sight.innerHTML = '<svg viewBox="0 0 64 64"><circle class="tg-s-bg" cx="32" cy="32" r="24"/><circle class="tg-s-fill" cx="32" cy="32" r="24"/><circle class="tg-s-dot" cx="32" cy="32" r="4"/></svg>';
    body.appendChild(sight); ring = sight.querySelector(".tg-s-fill");
    fov(); window.addEventListener("resize", fov);
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(fov, 80); }); });
    window.addEventListener("pointerdown", function () { ptrDown = true; }, true);
    window.addEventListener("pointerup", function () { ptrDown = false; }, true);
    window.addEventListener("pointercancel", function () { ptrDown = false; }, true);
    wireCards();
    rigHook();
    requestAnimationFrame(frame);
  }
  /* a tall phone screen sees as wide as a 0.7 frame would: the stations and the answer cards fit across */
  function fov() {
    var cam = document.querySelector("[camera]"); if (!cam) return;
    var a = innerWidth / Math.max(1, innerHeight), A = 0.7, f = 70;
    if (a < A) f = Math.min(96, 2 * Math.atan(Math.tan(35 * Math.PI / 180) * A / a) * 180 / Math.PI);
    cam.setAttribute("camera", "fov", +f.toFixed(1));
  }
  /* ---------- camera (DIRECTION.md §3) ----------
     A station opens: one short move frames it (the real thing it asks about, its hero and the answer cards), then the
     view is LOCKED while the pupil reads, does the task and chooses: dragging or turning the phone does not move it.
     After the right answer: a slow push-in (≈4 %) under the explanation. Closing frees the view with no jump.
     Reduced motion: a cut instead of the move, no push-in. */
  var RIG = { lock: null, push: { from: 1, to: 1, t0: 0, dur: 0 } }, FE = (window.FILM && FILM.ease) || { inOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; } };
  function camEl() { return document.querySelector("[camera]"); }
  function looks() { var c = camEl(); return c && c.components["look-controls"]; }
  function rigHook() {               // runs right after look-controls has turned the camera, in the same frame
    var lc = looks();
    if (!lc || lc.__tg || typeof lc.updateOrientation !== "function") return !!(lc && lc.__tg);
    var u0 = lc.updateOrientation; lc.__tg = 1;
    lc.updateOrientation = function () { u0.apply(this, arguments); rigTick(this); };
    return true;
  }
  function rigTick(lc) {
    var L = RIG.lock; if (!L) return;
    var o = lc.el.object3D, u = L.dur ? Math.min(1, (performance.now() - L.t0) / L.dur) : 1, e = FE.inOutCubic(u);
    var x = L.from.x + (L.to.x - L.from.x) * e, y = L.from.y + (L.to.y - L.from.y) * e, z = L.from.z * (1 - e);
    o.rotation.set(x, y, z);
    // keep look-controls in step (its own drag and the phone's turn are absorbed), so freeing the view does not jump
    var m = lc.magicWindowDeltaEuler || { x: 0, y: 0 };
    if (lc.yawObject) lc.yawObject.rotation.y = y - m.y;
    if (lc.pitchObject) lc.pitchObject.rotation.x = x - m.x;
  }
  function lockOn(k) {
    var c = camEl(); if (!c || !rigHook()) return 0;
    // a little upward tilt keeps the station's badge (where the right card lands) below the question card;
    // a wide screen sees less height, so it tilts a little more
    var r = c.object3D.rotation, ty = k * 2 * Math.PI / TOUR.done.length, tilt = innerWidth / Math.max(1, innerHeight) >= 0.7 ? 0.09 : 0.04;
    var from = { x: r.x, y: r.y, z: r.z }, to = { x: tilt, y: r.y + Math.atan2(Math.sin(ty - r.y), Math.cos(ty - r.y)), z: 0 };
    var span = Math.hypot(to.y - from.y, to.x - from.x), dur = calm() || span < 0.02 ? 0 : Math.round(Math.min(720, 300 + 420 * span / Math.PI));
    RIG.lock = { from: from, to: to, t0: performance.now(), dur: dur };
    return dur;
  }
  function lockOff() { RIG.lock = null; }
  function pushTo(z, ms) {
    if (!sc || !sc.camera) return;
    if (calm()) z = 1;
    RIG.push = { from: sc.camera.zoom || 1, to: z, t0: performance.now(), dur: ms };
  }
  function pushTick(now) {
    var P = RIG.push, cam = sc && sc.camera; if (!cam || !P.dur) return;
    var u = Math.min(1, (now - P.t0) / P.dur), z = P.from + (P.to - P.from) * FE.inOutCubic(u);
    if (Math.abs(cam.zoom - z) > 1e-4) { cam.zoom = z; cam.updateProjectionMatrix(); }
    if (u >= 1) P.dur = 0;
  }
  /* the station's own float and the pad's pulse hold still while its question is on screen */
  function holdStill(on) {
    Array.prototype.forEach.call(document.querySelectorAll("[station-badge]"), function (f) {
      var a = f.components && f.components.animation__float, ring = f.parentNode && f.parentNode.querySelector("a-ring");
      var b = ring && ring.components && ring.components.animation__pulse;
      [a, b].forEach(function (x) { if (x) { try { if (on) x.pause(); else x.play(); } catch (e) { /* ignore */ } } });
    });
  }
  /* the badge takes the card: a squash on impact, one overshoot, settle (x/y only) */
  var squash = [];
  function squashTick(now) {
    for (var i = squash.length - 1; i >= 0; i--) {
      var s = squash[i], q = Math.min(1, (now - s.t0) / 520), a = Math.pow(1 - q, 2) * Math.cos(q * Math.PI * 3);
      s.m.scale.set(s.base * (1 + 0.1 * a), s.base * (1 - 0.15 * a), s.base);
      if (q >= 1) { s.m.scale.setScalar(s.base); squash.splice(i, 1); }
    }
  }
  function faces() { return Array.prototype.map.call(document.querySelectorAll("[station-badge]"), function (e) { return e.getObject3D("mesh"); }); }
  function busy() {
    return TOUR.open >= 0 || !!document.querySelector(".overlay:not([hidden]), .sy-bar, .sy-title") || !$("loading").hidden;
  }

  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    // the sight: look at a lit station until the ring is full
    var k = -1;
    if (!busy() && !ptrDown && now > coolUntil) {
      RAY.setFromCamera({ x: 0, y: 0 }, sc.camera);
      var fs = faces(), hits = RAY.intersectObjects(fs.filter(Boolean), false);
      if (hits.length) { var i = fs.indexOf(hits[0].object); if (i >= 0 && !TOUR.done[i]) k = i; }
    }
    if (k >= 0 && k === fillK) {
      var before = fillP; fillP = Math.min(1, fillP + dt / FILL);
      if (Math.floor(before * 3) !== Math.floor(fillP * 3) && fillP < 1) GS.tick3(Math.floor(fillP * 3));
      if (fillP >= 1) { fillP = 0; fillK = -1; coolUntil = now + 1500; openK(k); }
    } else { fillK = k; fillP = k >= 0 ? 0.001 : Math.max(0, fillP - dt * 3); }
    sight.classList.toggle("on", k >= 0);
    sight.classList.toggle("off", busy());
    ring.style.strokeDashoffset = (151 * (1 - fillP)).toFixed(1);
    cardsTick(now, dt);
    squashTick(now);
    pushTick(now);
    GS.tick(now);
    requestAnimationFrame(frame);
  }
  function openK(k) {
    var chip = document.querySelectorAll("#dock .chip")[k];
    if (chip) chip.click();      // the tour turns to it and opens it
  }

  /* ---------- the station: question on top, answers as cards in the world ---------- */
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.classList && n.classList.contains("overlay") && n.querySelector("#st-q")) station(n); });
      Array.prototype.forEach.call(m.removedNodes, function (n) { if (n.classList && n.classList.contains("overlay") && n.querySelector("#st-q")) leave(); });
    });
  }).observe(body, { childList: true });

  var tip = null;
  function station(ov) {
    if (!body.classList.contains("tg")) return;
    var k = TOUR.open; if (k < 0 || !sc) return;
    ov.classList.add("tg-station"); body.classList.add("tg-open");
    var q = ov.querySelector("#st-q"), close = ov.querySelector(".btn.block");
    if (TOUR.done[k]) { ov.classList.add("tg-solved"); return; }
    tip = U.el("p", "tg-tip", "اضغط على البطاقة الصحيحة أمامك.");
    q.parentNode.insertBefore(tip, q.nextSibling);
    if (close) close.textContent = "رجوع";
    // the shot: key light on the real thing being asked about, the world holds still, one move frames the station,
    // then the view is locked; the question and the cards appear once the frame is set
    holdStill(true);
    if (school()) school().spot(k);
    var ms = lockOn(k);
    if (ms) { ov.classList.add("tg-framing"); setTimeout(function () { ov.classList.remove("tg-framing"); }, ms); }
    // in the classroom some stations start with a task done by hand (join the dots, count the squares); the cards come after it
    var myTip = tip;
    function cardsNow() { if (TOUR.open === k && tip === myTip && ov.isConnected) makeCards(ov, k); }
    function here() { return TOUR.open === k && tip === myTip && ov.isConnected; }
    function begin() {
      if (!here()) return;
      if (window.SCHOOL360 && SCHOOL360.task && SCHOOL360.task(k, { tip: tip, ready: cardsNow, sound: GS, head: HEAD })) return;
      makeCards(ov, k);
    }
    // «اكتشفْ!» (explore.js) first where the station has one: the pupil finds the rule by hand, then the question applies it.
    // The station's question voice waits until the card is closed.
    var ex = window.Explore && !EXPLORED[k] ? window.Explore.cfg("stations", k) : null;
    function discover() {
      if (!here()) return;
      if (!ex) { begin(); return; }
      ov.classList.add("tg-exploring");
      window.Explore.open(ex).then(function () {
        EXPLORED[k] = 1; ov.classList.remove("tg-exploring");
        if (!here()) return;
        var s = stationData(k); if (s && s.audio && s.audio.stem) U.say(s.audio.stem);
        begin();
      });
    }
    if (ex && U.stopVoice) U.stopVoice();
    if (ms) setTimeout(discover, ms); else discover();
  }
  var EXPLORED = {};
  function stationData(k) {
    var n = parseInt(U.param("path"), 10), paths = (U.data && U.data.paths) || [];
    var P = paths.filter(function (p) { return p.n === n && p.activity && p.activity.stations; })[0]
         || paths.filter(function (p) { return p.activity && p.activity.stations; })[0];
    return P ? P.activity.stations[k] : null;
  }
  function school() { return window.SCHOOL360 && SCHOOL360.api && SCHOOL360.api.spot ? SCHOOL360.api : null; }
  function makeCards(ov, k) {
    var btns = Array.prototype.slice.call(ov.querySelectorAll(".opt"));
    var a = -k * (2 * Math.PI / TOUR.done.length), n = btns.length, gap = n <= 2 ? 1.12 : Math.min(1.0, 3.1 / n);
    var dir = new T.Vector3(Math.sin(a), 0, -Math.cos(a)), right = new T.Vector3(Math.cos(a), 0, Math.sin(a));
    btns.forEach(function (b, i) {
      var c = { b: b, i: i, k: k, segs: segs(b.querySelector(".txt")), look: "" };
      c.text = c.segs.map(function (g) { return g.t || g.label; }).join("");
      c.cv = document.createElement("canvas"); c.cv.width = 512; c.cv.height = 400;
      c.tex = new T.CanvasTexture(c.cv); if ("colorSpace" in c.tex) c.tex.colorSpace = T.SRGBColorSpace; c.tex.anisotropy = 4;
      var mat = new T.MeshBasicMaterial({ map: c.tex, transparent: true, depthWrite: false, side: T.DoubleSide }); mat.toneMapped = false;
      c.mesh = new T.Mesh(new T.PlaneGeometry(0.92, 0.72), mat); c.mesh.userData.card = c; c.mesh.renderOrder = 5;
      c.home = dir.clone().multiplyScalar(2.4).addScaledVector(right, ((n - 1) / 2 - i) * gap); c.home.y = EYE - 0.7;
      c.mesh.position.copy(c.home); c.mesh.rotation.y = -a; c.mesh.scale.setScalar(0.001);
      c.t0 = performance.now() + 150 + i * 140;
      draw(c); sc.object3D.add(c.mesh); cards.push(c);
      c.segs.forEach(function (g) { if (g.img) g.img.onload = function () { draw(c); }; });
    });
  }
  /* an answer is text and/or shapes drawn as SVG (the site's shape icons): keep both, in reading order */
  function segs(el) {
    var out = [];
    (function walk(n) {
      Array.prototype.forEach.call(n.childNodes, function (ch) {
        if (ch.nodeType === 3) { if (ch.nodeValue.trim()) out.push({ t: ch.nodeValue }); }
        else if (ch.nodeName.toLowerCase() === "svg") {
          var x = ch.cloneNode(true); x.setAttribute("xmlns", "http://www.w3.org/2000/svg"); x.setAttribute("width", "96"); x.setAttribute("height", "96");
          var img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x.outerHTML);
          out.push({ img: img, label: ch.getAttribute("aria-label") || "" });
        } else if (ch.nodeType === 1) walk(ch);
      });
    })(el);
    return out;
  }
  function leave() {
    body.classList.remove("tg-open"); tip = null; coolUntil = performance.now() + 1200;
    if (window.SCHOOL360 && SCHOOL360.leave) SCHOOL360.leave();
    if (school()) school().spot(-1);
    lockOff(); pushTo(1, 450); holdStill(false);
    cards.forEach(function (c) { if (!c.fly) drop(c); else c.dropAfter = true; });
    cards = cards.filter(function (c) { return c.fly; });
  }
  function drop(c) { if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.tex.dispose(); c.mesh.material.dispose(); c.mesh.geometry.dispose(); }

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function draw(c) {
    // the card's ring: blue while choosing (no colour hints at the answer); gold = right; soft grey = wrong (never red)
    var g = c.cv.getContext("2d"), W = 512, H = 400, edge = c.look === "right" ? "#FFC21A" : c.look === "wrong" ? "#94A3B8" : C.accent;
    g.clearRect(0, 0, W, H);
    g.save(); g.shadowColor = "rgba(15,23,42,.28)"; g.shadowBlur = 26; g.shadowOffsetY = 10;
    rr(g, 22, 16, W - 44, H - 52, 46); g.fillStyle = c.look === "wrong" ? "#E2E8F0" : "#ffffff"; g.fill(); g.restore();
    rr(g, 22, 16, W - 44, H - 52, 46); g.lineWidth = 14; g.strokeStyle = edge; g.stroke();
    // the letter of the answer
    g.fillStyle = edge; g.beginPath(); g.arc(W - 74, 74, 34, 0, 7); g.fill();
    g.fillStyle = c.look === "right" ? "#1B2A5E" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
    g.font = "700 38px " + HEAD; g.fillText(c.look === "right" ? "✓" : c.look === "wrong" ? "✗" : LET[c.i], W - 74, 76);
    // the answer (words and shapes, right to left), as big as fits
    g.fillStyle = c.look === "wrong" ? "#64748B" : "#1E293B";
    var fs = c.segs.every(function (s) { return s.img; }) ? 214 : 124, wid = 0;
    function widths() {
      g.font = "700 " + fs + "px " + HEAD + ', "Segoe UI Symbol", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      wid = 0; c.segs.forEach(function (s) { s.w = s.img ? fs * 1.15 : g.measureText(s.t).width; wid += s.w; });
    }
    do { fs -= 4; widths(); } while (wid > W - 110 && fs > 34);
    var x = W / 2 + wid / 2; g.textAlign = "left";
    if (c.look === "wrong") g.globalAlpha = 0.55;
    c.segs.forEach(function (s) {
      x -= s.w;
      if (s.img) { if (s.img.complete && s.img.naturalWidth) g.drawImage(s.img, x + fs * 0.05, H / 2 + 6 - fs * 0.52, fs * 1.05, fs * 1.05); }
      else g.fillText(s.t, x, H / 2 + 6);
    });
    g.globalAlpha = 1;
    c.tex.needsUpdate = true;
  }
  function wireCards() {
    var cv = sc.canvas, sx = 0, sy = 0, hover = null;
    function hit(x, y) {
      if (!cards.length) return null;
      var r = cv.getBoundingClientRect();
      RAY.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, sc.camera);
      var live = cards.filter(function (c) { return !c.fly && !c.used && c.mesh.parent; }).map(function (c) { return c.mesh; });
      var h = RAY.intersectObjects(live, false);
      return h.length ? h[0].object.userData.card : null;
    }
    cv.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
    cv.addEventListener("pointerup", function (e) {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14) return;
      var c = hit(e.clientX, e.clientY); if (c) choose(c);
    });
    cv.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var c = hit(e.clientX, e.clientY);
      if (c !== hover) { hover = c; cv.style.cursor = c ? "pointer" : ""; }
      cards.forEach(function (x) { x.hover = x === c; });
    });
  }
  function choose(c) {
    if (c.used || c.fly || c.b.disabled) return;
    c.b.click();                                     // the tour checks it, speaks, scores, colours and plays right / wrong
    if (c.b.classList.contains("right")) {
      var now = performance.now(), eye = new T.Vector3(0, EYE, 0);
      c.look = "right"; draw(c); c.fly = { t0: now, from: c.mesh.position.clone() };
      // wind-up: the card pulls back a little toward the pupil before it flies
      c.fly.back = c.fly.from.clone().add(eye.clone().sub(c.fly.from).setY(0).normalize().multiplyScalar(0.12)); c.fly.back.y -= 0.05;
      var f = document.querySelectorAll("[station-badge]")[c.k], fm = f && f.getObject3D("mesh");
      c.fly.to = fm ? fm.getWorldPosition(new T.Vector3()) : f ? f.object3D.getWorldPosition(new T.Vector3()) : c.home.clone();
      c.fly.badge = fm || null;
      // the colour of this corner waits for the card, then comes back as a wave from the lit spot
      if (school()) school().hold(c.k, true);
      cards.forEach(function (x) { if (x !== c) x.fade = now; });
      if (tip) tip.hidden = true;
      pushTo(1.04, 2600);                            // a slow push-in under the explanation
      var close = document.querySelector(".overlay.tg-station .btn.block");
      if (close) { close.classList.add("tg-next"); }
    } else {
      // wrong: the tour's soft wood knock, a soft grey card and a small shake; the pupil chooses again
      c.used = true; c.look = "wrong"; c.shake = performance.now(); draw(c);
    }
  }
  var WIND = 180, FLY = 680;
  function landed(c) {
    if (c.fly.badge && !calm()) {
      var b = c.fly.badge; b.userData.base = b.userData.base || b.scale.x;
      squash.push({ m: b, base: b.userData.base, t0: performance.now() });
    }
    GS.thud(0.6);
    setTimeout(function () { if (window.FILM) FILM.sfx.sparkle(); }, 90);
    if (school()) { school().warm(); school().wave(c.k); }
  }
  function cardsTick(now, dt) {
    for (var j = cards.length - 1; j >= 0; j--) {
      var c = cards[j], m = c.mesh;
      if (c.fly) {
        var el = now - c.fly.t0, done = false;
        if (calm()) {                                // reduced motion: the flight becomes a fade
          m.material.opacity = Math.max(0, 1 - el / 300); done = el >= 300;
        } else if (el < WIND) {                      // anticipation: pull back and squash (x/y only)
          var a = FE.inOutCubic(el / WIND);
          m.position.lerpVectors(c.fly.from, c.fly.back, a); m.scale.set(1 + 0.06 * a, 1 - 0.12 * a, 1);
        } else {                                     // the flight: an arc into the station, stretched when fast
          if (!c.fly.sw) { c.fly.sw = 1; GS.whoosh(1.5, FLY / 1000); }
          var u = Math.min(1, (el - WIND) / FLY), p = FE.inOutCubic(u), pt = window.FILM ? FILM.arc(c.fly.back, c.fly.to, 0.55, p) : null;
          if (pt) m.position.set(pt.x, pt.y, pt.z); else { m.position.lerpVectors(c.fly.back, c.fly.to, p); m.position.y += Math.sin(Math.PI * u) * 0.55; }
          var s = Math.max(0.001, 1 - 0.82 * p), str = Math.sin(Math.PI * u);
          m.scale.set(s * (1 - 0.08 * str), s * (1 + 0.12 * str), 1);
          m.rotation.z = p * Math.PI * 2;
          done = u >= 1;
        }
        if (done) { landed(c); c.fly = null; c.used = true; drop(c); cards.splice(j, 1); }
        continue;
      }
      if (c.fade) { var v = Math.min(1, (now - c.fade) / 400); m.material.opacity = 1 - v; if (v >= 1 && m.visible) m.visible = false; continue; }
      // the cards pop in once, then hold still while the pupil reads and chooses (no bobbing)
      if (now >= c.t0 && !c.popped) { c.popped = true; if (window.FILM) FILM.sfx.pop(); }
      var g = now < c.t0 ? 0 : Math.min(1, (now - c.t0) / 450), s2 = calm() ? 1 : 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
      if (now < c.t0) s2 = 0.001;
      m.scale.setScalar(Math.max(0.001, s2 * (c.hover ? 1.08 : 1)));
      m.position.copy(c.home);
      if (c.shake) { var q = (now - c.shake) / 420; if (q < 1 && !calm()) m.position.addScaledVector(new T.Vector3(Math.cos(m.rotation.y), 0, -Math.sin(m.rotation.y)), Math.sin(q * Math.PI * 6) * 0.06 * (1 - q)); else c.shake = 0; }
    }
  }

  /* ---------- sound (Web Audio, made here; no files) ----------
     The HQ's tune: F C Dm Bb | F C Bb C at 96 bpm, a soft marimba (plucked chords), a round bass, a flute-like tune
     that rests every other time through its first half, a light kick and shaker. Wind always; birds grow with every
     station put back in colour. */
  var GS = (function () {
    var ctx = null, out = null, mus = null, amb = null, sfx = null, an = null, buf = null, timer = null, on = false;
    var nextT = 0, e8 = 0, bpm = 96, MUSV = 0.28, lastLvl = 1, lastAmb = 0, birdAt = 0;
    var CH = [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55], [46, 50, 53], [48, 52, 55]];
    var MEL = [[0, 72, 1.5], [1.5, 74, 0.5], [2, 76, 1], [3, 77, 1], [4, 79, 2], [6, 76, 1], [7, 72, 1],
      [8, 74, 1], [9, 77, 1], [10, 81, 1.5], [11.5, 79, 0.5], [12, 77, 2], [14, 74, 2],
      [16, 72, 1], [17, 76, 1], [18, 79, 1], [19, 84, 1], [20, 81, 1.5], [21.5, 79, 0.5], [22, 76, 2],
      [24, 77, 1], [25, 76, 1], [26, 74, 1], [27, 70, 1], [28, 72, 2], [30, 74, 1], [31, 76, 1]];
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function tone(type, f, t, a, peak, dur, dest, vib) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + a + dur + 0.05); }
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
    function kick(t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(mus); o.start(t); o.stop(t + 0.22);
    }
    function marimba(m, t) { var f = hz(m); tone("sine", f, t, 0.003, 0.07, 0.22); tone("sine", f * 4, t, 0.002, 0.012, 0.05); }
    function eighth(e, t, spb) {
      var pos = (e % 64) / 2, bar = Math.floor(pos / 4), inBar = pos % 4, ch = CH[bar], lp = Math.floor(e / 64);
      marimba(ch[[0, 1, 2, 1, 2, 0, 2, 1][e % 8]] + 12, t);
      if (inBar === 0 || inBar === 2.5) { var bn = ch[0] - 12; tone("triangle", hz(bn), t, 0.01, 0.2, (inBar === 0 ? 1.4 : 0.5) * spb); tone("sine", hz(bn + 12), t, 0.01, 0.04, spb); }
      if (inBar === 0 || inBar === 2) kick(t);
      if (pos % 1 === 0.5) hiss(t, "highpass", 6500, 0.7, 0.03, 0.05);
      if (inBar === 1 || inBar === 3) hiss(t, "bandpass", 2400, 1.2, 0.035, 0.07);
      if (lp % 2 === 1 && pos < 16) return;
      for (var i = 0; i < MEL.length; i++) if (MEL[i][0] === pos) tone("sine", hz(MEL[i][1]), t, 0.04, 0.12, 0.25 + MEL[i][2] * spb * 0.55, mus, true);
    }
    function pump() {
      if (!ctx) return;
      if (ctx.state !== "running") { nextT = ctx.currentTime + 0.1; return; }
      var spb = 60 / bpm;
      if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
      while (nextT < ctx.currentTime + 0.3) { eighth(e8, nextT, spb); e8++; nextT += spb / 2; }
    }
    function wind() {
      var s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      s.loop = true; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = 0.32;
      l.frequency.value = 0.08; lg.gain.value = 0.18; l.connect(lg); lg.connect(g.gain); l.start();
      s.connect(f); f.connect(g); g.connect(amb); s.start();
    }
    function chirp(level) {
      var t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 3), f0 = 2600 + Math.random() * 1500, dest = amb;
      if (ctx.createStereoPanner) { var pn = ctx.createStereoPanner(); pn.pan.value = Math.random() * 1.6 - 0.8; pn.connect(amb); dest = pn; }
      for (var i = 0; i < n; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain(), ti = t + i * 0.11;
        o.type = "sine"; o.frequency.setValueAtTime(f0, ti); o.frequency.exponentialRampToValueAtTime(f0 * 1.45, ti + 0.06);
        g.gain.setValueAtTime(0.0001, ti); g.gain.exponentialRampToValueAtTime(0.09 * level, ti + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.08);
        o.connect(g); g.connect(dest); o.start(ti); o.stop(ti + 0.1);
      }
    }
    // voice on top (DIRECTION.md §4): the music follows FILM.musicLevel() — 1, 0.4 (≈ −8 dB) while any voice plays,
    // near-silence during FILM.hush(); a story bar on screen counts as a voice line too
    function level() {
      var l = window.FILM && FILM.musicLevel ? FILM.musicLevel() : (window.speechSynthesis && speechSynthesis.speaking ? 0.4 : 1);
      if (document.querySelector(".sy-bar")) l = Math.min(l, 0.4);
      return l;
    }
    function unlock() {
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
          on = true; wind(); e8 = 0; nextT = ctx.currentTime + 0.3; lastLvl = level();
          mus.gain.setTargetAtTime(MUSV * lastLvl, ctx.currentTime, 1.2); amb.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
          timer = setInterval(pump, 50);
        }
      } catch (e) { ctx = null; }
    }
    function tick(now) {
      if (!ctx) return;
      if (U.isMuted()) { if (ctx.state === "running") ctx.suspend(); return; }
      if (ctx.state === "suspended" && !document.hidden) ctx.resume();
      if (on) {                       // checked every frame: a hush must bite at once; the music comes back slowly
        var l = level();
        if (l !== lastLvl) { mus.gain.setTargetAtTime(MUSV * l, ctx.currentTime, l < lastLvl ? 0.06 : 0.4); lastLvl = l; }
      }
      if (now - lastAmb < 200) return;
      lastAmb = now;
      var done = TOUR.done.filter(Boolean).length / TOUR.done.length;
      if (now > birdAt) { if (Math.random() < 0.15 + 0.85 * done) chirp(0.6 + 0.4 * done); birdAt = now + 800 + Math.random() * 2400; }
    }
    function ok() { return ctx && ctx.state === "running"; }
    return {
      unlock: unlock, tick: tick,
      stop: function () { on = false; if (timer) clearInterval(timer); timer = null; if (ctx) try { ctx.close(); } catch (e) { /* ignore */ } ctx = null; },
      tick3: function (n) { if (ok()) tone("sine", [660, 880, 1100][n] || 660, ctx.currentTime, 0.005, 0.08, 0.09, sfx); },
      // one sound per meaning on every page: the flight and landing sounds are the film kit's (film.js)
      whoosh: function (speed, dur) { if (window.FILM) FILM.sfx.whoosh(speed || 1.2, dur || 0.5); },
      thud: function (w) { if (window.FILM) FILM.sfx.thud(w || 0.7); },
      level: function () {
        if (!an) return null;
        var d = new Float32Array(an.fftSize), s = 0; an.getFloatTimeDomainData(d);
        for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        return Math.round(10 * Math.log10(s / d.length + 1e-12) * 10) / 10;
      },
      state: function () { return ctx ? { state: ctx.state, music: +mus.gain.value.toFixed(3), level: lastLvl } : null; }
    };
  })();

  // for testing in the browser console
  window.TOURGAME = {
    sound: function () { return { mix: GS.level(), info: GS.state() }; },
    cards: function () { return cards.map(function (c) { return { text: c.text, look: c.look, fly: !!c.fly, used: !!c.used }; }); },
    tapCard: function (i) { if (cards[i]) choose(cards[i]); },
    cardScreen: function (i) {
      var c = cards[i]; if (!c || !sc) return null;
      var v = c.mesh.getWorldPosition(new T.Vector3()).project(sc.camera);
      return { x: Math.round((v.x + 1) / 2 * innerWidth), y: Math.round((1 - v.y) / 2 * innerHeight) };
    },
    sight: function () { return { k: fillK, p: +fillP.toFixed(2) }; }
  };
})();
