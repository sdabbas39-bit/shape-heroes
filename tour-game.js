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
     put back in colour, the sight's ticks, a whoosh when a card flies. Follows the mute button; softer while a hero speaks.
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
    requestAnimationFrame(frame);
  }
  /* a tall phone screen sees as wide as a 0.7 frame would: the stations and the answer cards fit across */
  function fov() {
    var cam = document.querySelector("[camera]"); if (!cam) return;
    var a = innerWidth / Math.max(1, innerHeight), A = 0.7, f = 70;
    if (a < A) f = Math.min(96, 2 * Math.atan(Math.tan(35 * Math.PI / 180) * A / a) * 180 / Math.PI);
    cam.setAttribute("camera", "fov", +f.toFixed(1));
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
    // in the classroom some stations start with a task done by hand (join the dots, count the squares); the cards come after it
    var myTip = tip;
    function cardsNow() { if (TOUR.open === k && tip === myTip && ov.isConnected) makeCards(ov, k); }
    if (window.SCHOOL360 && SCHOOL360.task && SCHOOL360.task(k, { tip: tip, ready: cardsNow, sound: GS, head: HEAD })) return;
    makeCards(ov, k);
  }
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
      c.t0 = performance.now() + 250 + i * 140; c.ph = i * 1.7;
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
    cards.forEach(function (c) { if (!c.fly) drop(c); else c.dropAfter = true; });
    cards = cards.filter(function (c) { return c.fly; });
  }
  function drop(c) { if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.tex.dispose(); c.mesh.material.dispose(); c.mesh.geometry.dispose(); }

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function draw(c) {
    var g = c.cv.getContext("2d"), W = 512, H = 400, edge = c.look === "right" ? C.ok : c.look === "wrong" ? "#94A3B8" : C.accent2;
    g.clearRect(0, 0, W, H);
    g.save(); g.shadowColor = "rgba(15,23,42,.28)"; g.shadowBlur = 26; g.shadowOffsetY = 10;
    rr(g, 22, 16, W - 44, H - 52, 46); g.fillStyle = c.look === "wrong" ? "#E2E8F0" : "#ffffff"; g.fill(); g.restore();
    rr(g, 22, 16, W - 44, H - 52, 46); g.lineWidth = 14; g.strokeStyle = edge; g.stroke();
    // the letter of the answer
    g.fillStyle = edge; g.beginPath(); g.arc(W - 74, 74, 34, 0, 7); g.fill();
    g.fillStyle = c.look === "wrong" ? "#fff" : "#1F1300"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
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
    c.b.click();                                     // the tour checks it, speaks, scores and colours
    if (c.b.classList.contains("right")) {
      c.look = "right"; draw(c); c.fly = { t0: performance.now(), from: c.mesh.position.clone() };
      var f = document.querySelectorAll("[station-badge]")[c.k], fm = f && f.getObject3D("mesh"); c.fly.to = fm ? fm.getWorldPosition(new T.Vector3()) : f ? f.object3D.getWorldPosition(new T.Vector3()) : c.home.clone();
      cards.forEach(function (x) { if (x !== c) x.fade = performance.now(); });
      if (tip) tip.hidden = true;
      GS.whoosh();
      var close = document.querySelector(".overlay.tg-station .btn.block");
      if (close) { close.classList.add("tg-next"); }
    } else {
      c.used = true; c.look = "wrong"; c.shake = performance.now(); draw(c); GS.thud();
    }
  }
  function cardsTick(now, dt) {
    for (var j = cards.length - 1; j >= 0; j--) {
      var c = cards[j], m = c.mesh;
      if (c.fly) {
        var u = Math.min(1, (now - c.fly.t0) / 750), e = u * u * (3 - 2 * u);
        m.position.lerpVectors(c.fly.from, c.fly.to, e); m.position.y += Math.sin(Math.PI * u) * 0.5;
        m.scale.setScalar(Math.max(0.001, 1 - 0.85 * e)); m.rotation.z = e * Math.PI * 2;
        if (u >= 1) { c.fly = null; c.used = true; drop(c); cards.splice(j, 1); }
        continue;
      }
      if (c.fade) { var v = Math.min(1, (now - c.fade) / 400); m.material.opacity = 1 - v; if (v >= 1 && m.visible) m.visible = false; continue; }
      var g = now < c.t0 ? 0 : Math.min(1, (now - c.t0) / 450), s = calm() ? 1 : 1 + 2.7 * Math.pow(g - 1, 3) + 1.7 * Math.pow(g - 1, 2);
      if (now < c.t0) s = 0.001;
      m.scale.setScalar(Math.max(0.001, s * (c.hover ? 1.08 : 1)));
      m.position.copy(c.home);
      if (!calm()) m.position.y += Math.sin(now / 650 + c.ph) * 0.03;
      if (c.shake) { var q = (now - c.shake) / 420; if (q < 1) m.position.addScaledVector(new T.Vector3(Math.cos(m.rotation.y), 0, -Math.sin(m.rotation.y)), Math.sin(q * Math.PI * 6) * 0.06 * (1 - q)); else c.shake = 0; }
    }
  }

  /* ---------- sound (Web Audio, made here; no files) ----------
     The HQ's tune: F C Dm Bb | F C Bb C at 96 bpm, a soft marimba (plucked chords), a round bass, a flute-like tune
     that rests every other time through its first half, a light kick and shaker. Wind always; birds grow with every
     station put back in colour. */
  var GS = (function () {
    var ctx = null, out = null, mus = null, amb = null, sfx = null, an = null, buf = null, timer = null, on = false;
    var nextT = 0, e8 = 0, bpm = 96, MUSV = 0.28, duckUntil = 0, lastAmb = 0, birdAt = 0;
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
    // a hero's voice (U.say) makes the music softer for a few seconds
    var say0 = U.say;
    U.say = function () { duckUntil = performance.now() + 4500; return say0.apply(U, arguments); };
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
          on = true; wind(); e8 = 0; nextT = ctx.currentTime + 0.3;
          mus.gain.setTargetAtTime(MUSV, ctx.currentTime, 1.2); amb.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
          timer = setInterval(pump, 50);
        }
      } catch (e) { ctx = null; }
    }
    function tick(now) {
      if (!ctx) return;
      if (U.isMuted()) { if (ctx.state === "running") ctx.suspend(); return; }
      if (ctx.state === "suspended" && !document.hidden) ctx.resume();
      if (now - lastAmb < 200) return;
      lastAmb = now;
      var talk = now < duckUntil || !!document.querySelector(".sy-bar") || !!(window.speechSynthesis && speechSynthesis.speaking);
      mus.gain.setTargetAtTime(MUSV * (talk ? 0.35 : 1), ctx.currentTime, 0.35);
      var done = TOUR.done.filter(Boolean).length / TOUR.done.length;
      if (now > birdAt) { if (Math.random() < 0.15 + 0.85 * done) chirp(0.6 + 0.4 * done); birdAt = now + 800 + Math.random() * 2400; }
    }
    function ok() { return ctx && ctx.state === "running"; }
    return {
      unlock: unlock, tick: tick,
      stop: function () { on = false; if (timer) clearInterval(timer); timer = null; if (ctx) try { ctx.close(); } catch (e) { /* ignore */ } ctx = null; },
      tick3: function (n) { if (ok()) tone("sine", [660, 880, 1100][n] || 660, ctx.currentTime, 0.005, 0.08, 0.09, sfx); },
      whoosh: function () {
        if (!ok()) return;
        var t = ctx.currentTime, s = noise(), b = ctx.createBiquadFilter(), g = ctx.createGain();
        b.type = "bandpass"; b.Q.value = 1.4; b.frequency.setValueAtTime(500, t); b.frequency.exponentialRampToValueAtTime(3200, t + 0.5);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        s.connect(b); b.connect(g); g.connect(sfx); s.start(t); s.stop(t + 0.7);
      },
      thud: function () { if (ok()) { tone("sine", 150, ctx.currentTime, 0.004, 0.25, 0.16, sfx); hiss(ctx.currentTime, "lowpass", 400, 0.8, 0.2, 0.1, sfx); } },
      level: function () {
        if (!an) return null;
        var d = new Float32Array(an.fftSize), s = 0; an.getFloatTimeDomainData(d);
        for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        return Math.round(10 * Math.log10(s / d.length + 1e-12) * 10) / 10;
      },
      state: function () { return ctx ? { state: ctx.state, music: +mus.gain.value.toFixed(2) } : null; }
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
