/* explore.js : «اكتشفْ!» — guided discovery before a challenge (path-1 game, path-2 tour).
   The pupil changes a plane shape with their own hands, watches its name, says what they found, and only then
   applies it in the challenge. Copied into site/ by tools/site_post.py; loaded on game.html and tour360.html.

   Explore.open(cfg) -> Promise, resolved when the pupil has found the rule and pressed «طبّقْ ما اكتشفتَه».
   cfg = project.json → paths[i].activity.levels[k].explore / stations[k].explore (site/explore-data.js carries them):
     shape     "square" or ["triangle", "rectangle"] (one or two plane shapes, flat, in the heroes' colours)
     tools     any of "color" (لوّنْ), "turn" (أدِرْ), "size" (كبّرْ وصغّرْ), "flip" (اقلبْ), "stretch" (اسحبْ لتمدّه)
     say       the instruction line · question, options [2], answer (0|1), rule (one sentence)
   Explore.cfg("levels"|"stations", k): the cfg of the page's level / station k (null when it has none).

   Flow: try the tools (each change has one short sound; the name pill bounces when the name stays — it changes only
   when a square is stretched into a rectangle) → once every tool was tried, «ماذا اكتشفتَ؟» with two neutral answers →
   right: sparkle + «اكتشفتَ القاعدة!» + the rule + «طبّقْ ما اكتشفتَه» · wrong: «لنجرّبْ معاً مرّةً أخرى», the shape
   replays the changes slowly with a light on the name, then the question comes back (no red, no harsh sound).
   Motion (DIRECTION.md): anticipation, overshoot and settle, x/y squash only; nothing moves while the question is on
   screen; reduced motion = no tweens. After 60 s without a tap the tools pulse gently. Escape never closes it. */
(function () {
  "use strict";
  var U = window.UI || {};
  var INK = "#1B2A5E";
  var SH = {
    circle: ["دائرة", "#F87171"], triangle: ["مثلث", "#34D399"], square: ["مربع", "#A78BFA"], rectangle: ["مستطيل", "#FB923C"],
    parallelogram: ["متوازي أضلاع", "#22D3EE"], hexagon: ["شكل سداسي", "#FACC15"], trapezoid: ["شبه منحرف", "#F472B6"]
  };
  var COLORS = ["#F87171", "#FB923C", "#FACC15", "#34D399", "#22D3EE", "#A78BFA", "#F472B6"];
  var HALF = { circle: 50, triangle: 54, square: 45, rectangle: 66, parallelogram: 68, hexagon: 52, trapezoid: 64 };
  var STRETCH_AT = 1.15, STRETCH_MAX = 1.72, SIZES = [1.3, 0.62, 1];
  var ICON = {
    color: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.6 0-.9-.8-1.3-.8-2.1 0-.9.8-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.4-4-7.8-9-7.8z"/>' +
      '<circle cx="7.6" cy="11.2" r="1.2"/><circle cx="10.6" cy="7.2" r="1.2"/><circle cx="15.2" cy="7.6" r="1.2"/>',
    turn: '<path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4v4.5h-4.5"/>',
    size: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',
    flip: '<path d="M12 3v18M7 7l5-4 5 4M7 17l5 4 5-4"/>',
    stretch: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
    speaker: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    lens: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    star: '<path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6 6.6 19.5l1.1-6.1L3.2 9.2l6.1-.8z"/>'
  };
  var TOOL = {
    color: { label: "لوّنْ", replay: "نُغيّرُ لونَه… انظرْ إلى الاسم.", replay2: "نُغيّرُ لونَهما… انظرْ إلى الاسمين." },
    turn: { label: "أدِرْ", replay: "نُديرُه… انظرْ إلى الاسم.", replay2: "نُديرُهما… انظرْ إلى الاسمين." },
    size: { label: "كبّرْ وصغّرْ", replay: "نُكبّرُه ثم نُصغّرُه… انظرْ إلى الاسم.", replay2: "نُكبّرُهما ثم نُصغّرُهما… انظرْ إلى الاسمين." },
    flip: { label: "اقلبْ", replay: "نقلبُه… انظرْ إلى الاسم.", replay2: "نقلبُهما… انظرْ إلى الاسمين." },
    stretch: { label: "اسحبْ لتمدّه", replay: "نمدُّه من طرفه… انظرْ إلى الاسم!" }
  };

  function svgI(k, cls) { return '<svg class="' + (cls || "ex-ic") + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function calm() { return window.FILM && FILM.reduced ? FILM.reduced() : (U.reduced ? U.reduced() : false); }
  function snd(k, a, b) { try { if (U.sfx && U.sfx[k]) U.sfx[k](a, b); } catch (e) { /* silent */ } }
  var E = (window.FILM && FILM.ease) || {};
  function outC(p) { return 1 - Math.pow(1 - p, 3); }
  function inOut(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  var settle = E.settle || function (p) {   // 0 → 1.06 → 0.985 → 1
    if (p < 0.55) return 1.06 * outC(p / 0.55);
    if (p < 0.8) return 1.06 - 0.075 * inOut((p - 0.55) / 0.25);
    return 0.985 + 0.015 * inOut((p - 0.8) / 0.2);
  };
  // the next frame, or a timer when the browser holds frames back (a page in the background, some web views):
  // a change always finishes, so the card never waits for ever
  function nextFrame(fn) {
    var fired = false, a = requestAnimationFrame(go), b = setTimeout(go, 40);
    function go() { if (fired) return; fired = true; cancelAnimationFrame(a); clearTimeout(b); fn(performance.now()); }
  }
  function tween(ms, fn) {
    return new Promise(function (res) {
      if (calm() || !ms) { fn(1); res(); return; }
      var t0 = performance.now();
      (function f(now) {
        var p = Math.min(1, Math.max(0, (now - t0) / ms)); fn(p);
        if (p < 1) nextFrame(f); else res();
      })(t0);
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, calm() ? Math.min(ms, 400) : ms); }); }
  function geo(kind) {
    switch (kind) {
      case "circle": return '<circle r="50"/>';
      case "triangle": return '<polygon points="0,-62 54,31 -54,31"/>';
      case "square": return '<rect x="-45" y="-45" width="90" height="90" rx="3"/>';
      case "rectangle": return '<rect x="-66" y="-38" width="132" height="76" rx="3"/>';
      case "parallelogram": return '<polygon points="-38,-36 68,-36 38,36 -68,36"/>';
      case "hexagon": return '<polygon points="52,0 26,45 -26,45 -52,0 -26,-45 26,-45"/>';
      case "trapezoid": return '<polygon points="-34,-36 34,-36 64,36 -64,36"/>';
    }
    return "";
  }

  /* ---------- the cfg of the page's level / station (site/explore-data.js, from project.json) ---------- */
  function cfgFor(kind, k) {
    var paths = (U.data && U.data.paths) || [], n = parseInt(U.param ? U.param("path") : "", 10);
    var P = paths.filter(function (p) { return p.n === n && p.activity && p.activity[kind]; })[0]
         || (isNaN(n) ? paths.filter(function (p) { return p.activity && p.activity[kind]; })[0] : null);
    if (!P) return null;
    var own = (P.activity[kind][k] || {}).explore, D = window.EXPLORE_DATA || {}, list = D[P.n] || D[String(P.n)] || [];
    return own || list[k] || null;
  }

  var live = null;
  function open(cfg) {
    if (live) return live.promise;
    var done, promise = new Promise(function (r) { done = r; });
    live = { promise: promise };
    var kinds = (Array.isArray(cfg.shape) ? cfg.shape : [cfg.shape]).filter(function (s) { return SH[s]; }).slice(0, 2);
    if (!kinds.length) kinds = ["square"];
    var tools = (cfg.tools || []).filter(function (t) { return TOOL[t]; });
    if (!tools.length) tools = ["color"];
    if (U.stopVoice) U.stopVoice();
    var lastFocus = document.activeElement;

    /* ---------- the card ---------- */
    var wrap = el("div", "ex-wrap"), card = el("div", "ex-card");
    card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-labelledby", "ex-title");
    var two = kinds.length > 1, W = two ? 230 : 120;
    var svg = '<svg class="ex-svg' + (two ? " two" : "") + '" viewBox="' + (-W) + ' -108 ' + (2 * W) + ' 216" role="img" aria-label="' +
      esc(kinds.map(function (k) { return SH[k][0]; }).join(" و")) + '">';
    kinds.forEach(function (k, i) {
      var cx = two ? (i === 0 ? 115 : -115) : 0;     // the first shape on the right (Arabic reading order)
      svg += '<g transform="translate(' + cx + ',0)"><ellipse class="ex-shadow" cx="0" cy="92" rx="50" ry="7"/>' +
        '<g class="ex-body"><g class="ex-fill" fill="' + SH[k][1] + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round">' +
        geo(k).replace("/>", ' vector-effect="non-scaling-stroke"/>') + "</g></g></g>";
    });
    var canStretch = tools.indexOf("stretch") >= 0 && kinds[0] === "square";
    if (canStretch) {
      svg += '<g class="ex-handle" tabindex="-1"><circle class="ex-hit" r="36"/><circle class="ex-knob" r="17"/>' +
        '<path class="ex-arrows" d="M-9 0h18M-5-5l-4 5 4 5M5-5l4 5-4 5"/></g>';
    }
    svg += "</svg>";
    card.innerHTML =
      '<div class="ex-head"><h2 class="ex-badge" id="ex-title">' + svgI("lens") + "<span>اكتشفْ!</span></h2>" +
      '<button class="ex-listen" type="button" data-tts-only aria-label="استمعْ">' + svgI("speaker") + "</button></div>" +
      '<p class="ex-say"></p>' +
      '<div class="ex-stage">' + svg + "</div>" +
      '<div class="ex-names' + (two ? " two" : "") + '"></div>' +
      '<div class="ex-play"><div class="ex-tools" role="group" aria-label="الأدوات"></div></div>' +
      '<div class="ex-ask" hidden><h3 class="ex-ask-t" tabindex="-1">ماذا اكتشفتَ؟</h3><p class="ex-q"></p><div class="ex-opts" role="group"></div></div>' +
      '<p class="ex-msg" hidden aria-live="polite"></p>' +
      '<div class="ex-found" hidden><h3>' + svgI("star", "ex-st") + "<span>اكتشفتَ القاعدة!</span>" + svgI("star", "ex-st") + "</h3>" +
      '<p class="ex-rule"></p><button class="ex-go" type="button">طبّقْ ما اكتشفتَه</button></div>';
    wrap.appendChild(card); document.body.appendChild(wrap);
    document.body.classList.add("ex-on");
    var $ = function (s) { return card.querySelector(s); };
    var sayP = $(".ex-say"), toolsBox = $(".ex-tools"), play = $(".ex-play"), ask = $(".ex-ask"), msg = $(".ex-msg"),
      found = $(".ex-found"), opts = $(".ex-opts"), names = $(".ex-names"), svgEl = $(".ex-svg"), listen = $(".ex-listen");
    sayP.textContent = cfg.say || "جرّبِ الأدوات، وانظرْ إلى الاسم.";
    $(".ex-q").textContent = cfg.question || "";
    $(".ex-rule").textContent = cfg.rule || "";
    listen.hidden = !(U.canSpeak && U.canSpeak());

    /* ---------- the shapes ---------- */
    var shapes = kinds.map(function (k, i) {
      var g = svgEl.querySelectorAll(".ex-body")[i];
      var pill = el("p", "ex-pill", "<small>الاسم:</small> <b></b>");
      pill.setAttribute("aria-live", "polite");
      names.appendChild(pill);
      var s = { kind: k, color: SH[k][1], rot: 0, s: 1, sx: 1, fl: 1, qx: 1, qy: 1, szi: 0, body: g, fill: g.querySelector(".ex-fill"),
        shadow: svgEl.querySelectorAll(".ex-shadow")[i], pill: pill, nameEl: pill.querySelector("b"), name: "" };
      s.name = nameOf(s); s.nameEl.textContent = s.name;
      return s;
    });
    var handle = canStretch ? svgEl.querySelector(".ex-handle") : null;
    var K = two ? 1.12 : 1.18;             // one shape alone is drawn bigger
    function maxStretch(s) { return Math.max(STRETCH_AT + 0.2, Math.min(STRETCH_MAX, 100 / (HALF.square * s.s * K))); }   // stays inside the stage
    function nameOf(s) { return s.kind === "square" && s.sx >= STRETCH_AT ? SH.rectangle[0] : SH[s.kind][0]; }
    function fit(s) {                       // a tilted square grows taller: keep its corner above the name pill
      if (s.kind !== "square") return 1;
      var a = s.rot * Math.PI / 180, ey = HALF.square * K * s.s * (s.sx * Math.abs(Math.sin(a)) + Math.abs(Math.cos(a)));
      return Math.min(1, 78 / ey);
    }
    function render(s) {
      var f = fit(s), ax = K * s.s * s.sx * s.qx * f, ay = K * s.s * s.fl * s.qy * f;
      s.body.setAttribute("transform", "rotate(" + s.rot.toFixed(2) + ") scale(" + ax.toFixed(4) + "," + ay.toFixed(4) + ")");
      s.shadow.setAttribute("rx", (HALF[s.kind] * K * s.s * Math.max(1, s.sx) * 0.95).toFixed(1));
      if (handle && s === shapes[0]) placeHandle();
    }
    function placeHandle() {
      var s = shapes[0], a = s.rot * Math.PI / 180, d = HALF.square * K * s.s * s.sx * s.qx * fit(s) + 3;
      handle.setAttribute("transform", "translate(" + (Math.cos(a) * d).toFixed(1) + "," + (Math.sin(a) * d).toFixed(1) + ")");
    }
    function bump(elm, cls) { elm.classList.remove("ex-same", "ex-new"); void elm.offsetWidth; elm.classList.add(cls); }
    function nameCheck(s, bounce) {
      var nm = nameOf(s);
      if (nm !== s.name) { s.name = nm; s.nameEl.textContent = nm; bump(s.pill, "ex-new"); snd("sparkle"); }
      else if (bounce) bump(s.pill, "ex-same");
    }
    shapes.forEach(render);

    /* ---------- the changes (each returns a promise; slow = the replay) ---------- */
    var ci = -1;
    function doColor(slow) {
      ci = (ci + 1) % COLORS.length;
      if (COLORS[ci] === shapes[0].color) ci = (ci + 1) % COLORS.length;
      snd("pop");
      shapes.forEach(function (s) { s.color = COLORS[ci]; s.fill.setAttribute("fill", s.color); });
      var t = slow ? 900 : 420, named = false;
      return tween(t, function (p) {
        var k = Math.sin(p * Math.PI) * (1 - p) * 1.6;
        shapes.forEach(function (s) { s.qx = 1 + 0.09 * k; s.qy = 1 - 0.09 * k; render(s); });
        if (!named && p > 0.45) { named = true; shapes.forEach(function (s) { nameCheck(s, true); }); }
      }).then(function () { if (!named) shapes.forEach(function (s) { nameCheck(s, true); }); });
    }
    function doTurn(slow) {
      var t = slow ? 1500 : 760, named = false;
      var step60 = tools.indexOf("flip") < 0;     // flip + 60° would bring a triangle back to how it started
      shapes.forEach(function (s) { s.r0 = s.rot; s.r1 = s.rot + ((s.kind === "triangle" || s.kind === "hexagon") && step60 ? 60 : 45); });
      return tween(t, function (p) {
        shapes.forEach(function (s) {
          if (p < 0.24) s.rot = s.r0 - 9 * outC(p / 0.24);           // anticipation: a small turn back
          else { if (!s.wh) { s.wh = 1; if (s === shapes[0]) snd("whoosh", slow ? 0.6 : 0.9, 0.4); } s.rot = s.r0 - 9 + (s.r1 - s.r0 + 9) * settle((p - 0.24) / 0.76); }
          render(s);
        });
        if (!named && p > 0.8) { named = true; shapes.forEach(function (s) { nameCheck(s, true); }); }
      }).then(function () { shapes.forEach(function (s) { s.wh = 0; s.rot = s.r1 % 360; render(s); if (!named) nameCheck(s, true); }); });
    }
    function sizeTo(s1, slow) {
      var t = slow ? 1300 : 700, named = false, grow = s1 > shapes[0].s;
      shapes.forEach(function (s) { s.s0 = s.s; });
      return tween(t, function (p) {
        shapes.forEach(function (s) {
          if (p < 0.22) { var a = outC(p / 0.22); s.qx = 1 + 0.08 * a; s.qy = 1 - 0.12 * a; }        // anticipation: crouch (x/y)
          else {
            var q = (p - 0.22) / 0.78, k = Math.pow(1 - q, 2) * Math.cos(q * Math.PI * 2.5);
            if (!s.sn) { s.sn = 1; if (s === shapes[0]) snd(grow ? "pop" : "thud", grow ? undefined : 0.45); }
            s.s = s.s0 + (s1 - s.s0) * settle(q); s.qx = 1 + 0.08 * k; s.qy = 1 - 0.12 * k;
          }
          render(s);
        });
        if (!named && p > 0.75) { named = true; shapes.forEach(function (s) { nameCheck(s, true); }); }
      }).then(function () { shapes.forEach(function (s) { s.sn = 0; s.s = s1; s.qx = s.qy = 1; render(s); if (!named) nameCheck(s, true); }); });
    }
    function doSize(slow) { var s = shapes[0], s1 = SIZES[s.szi % SIZES.length]; s.szi++; return sizeTo(s1, slow); }
    function doFlip(slow) {
      var t = slow ? 1300 : 680, named = false;
      shapes.forEach(function (s) { s.f0 = s.fl; s.f1 = -s.fl; });
      return tween(t, function (p) {
        shapes.forEach(function (s) {
          if (p < 0.2) s.fl = s.f0 * (1 + 0.08 * outC(p / 0.2));             // anticipation: a little stretch first
          else { if (!s.wh) { s.wh = 1; if (s === shapes[0]) snd("whoosh", 1.1, 0.32); } s.fl = s.f0 * 1.08 + (s.f1 - s.f0 * 1.08) * settle((p - 0.2) / 0.8); }
          render(s);
        });
        if (!named && p > 0.8) { named = true; shapes.forEach(function (s) { nameCheck(s, true); }); }
      }).then(function () { shapes.forEach(function (s) { s.wh = 0; s.fl = s.f1; render(s); if (!named) nameCheck(s, true); }); });
    }
    function stretchTo(x1, slow) {
      var s = shapes[0], x0 = s.sx, t = slow ? 1600 : 720, out = x1 > x0;
      snd("whoosh", slow ? 0.6 : 0.9, slow ? 0.6 : 0.4);
      return tween(t, function (p) {
        if (p < 0.2) s.sx = x0 + (out ? -0.05 : 0.05) * outC(p / 0.2);
        else s.sx = x0 + (out ? -0.05 : 0.05) + (x1 - x0 + (out ? 0.05 : -0.05)) * settle((p - 0.2) / 0.8);
        render(s); nameCheck(s, false);
      }).then(function () { s.sx = x1; render(s); nameCheck(s, false); });
    }
    function doStretch(slow) { var s = shapes[0]; return stretchTo(s.sx < STRETCH_AT ? Math.min(1.62, maxStretch(s)) : 1, slow); }
    var DO = { color: doColor, turn: doTurn, size: doSize, flip: doFlip, stretch: doStretch };

    /* ---------- tools ---------- */
    var tried = {}, taps = 0, busy = false, phase = "play", ready = false, nudgeT = 0, everRect = false;
    var btns = {};
    tools.forEach(function (t) {
      var b = el("button", "ex-tool", svgI(t) + "<span>" + TOOL[t].label + '</span><i class="ex-tick" aria-hidden="true">' + svgI("check") + "</i>");
      b.type = "button"; b.dataset.tool = t;
      b.addEventListener("click", function () { use(t); });
      toolsBox.appendChild(b); btns[t] = b;
    });
    function mark(t) {
      taps++;
      if (t === "stretch" && !everRect) return check();         // the stretch counts once the square has become a rectangle
      if (!tried[t]) { tried[t] = 1; btns[t].classList.add("done"); btns[t].setAttribute("aria-label", TOOL[t].label + "، جرّبتَه"); }
      check();
    }
    function use(t) {
      if (busy || phase !== "play" || ready) return;
      busy = true; poke();
      DO[t](false).then(function () {
        busy = false;
        if (t === "stretch" && shapes[0].sx >= STRETCH_AT) everRect = true;
        mark(t);
      });
    }
    function check() {
      var all = tools.every(function (t) { return tried[t]; }), need = tools.length === 1 ? 2 : tools.length;
      if (ready || !((all && taps >= need) || taps >= 9)) return;
      ready = true;
      Object.keys(btns).forEach(function (t) { btns[t].disabled = true; });
      if (handle) handle.classList.add("off");
      setTimeout(askNow, calm() ? 300 : 900);
    }

    /* ---------- the stretch handle: drag it sideways; past a point the square becomes a rectangle ---------- */
    if (handle) {
      var drag = null;
      var toSvg = function (e) {
        var m = svgEl.getScreenCTM(); if (!m) return null;
        var pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(m.inverse());
      };
      handle.addEventListener("pointerdown", function (e) {
        if (busy || phase !== "play" || ready) return;
        e.preventDefault(); poke();
        try { handle.setPointerCapture(e.pointerId); } catch (x) { /* old browser */ }
        drag = { id: e.pointerId }; handle.classList.add("drag"); busy = true;
      });
      handle.addEventListener("pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var p = toSvg(e); if (!p) return;
        var s = shapes[0], a = s.rot * Math.PI / 180, d = p.x * Math.cos(a) + p.y * Math.sin(a);
        s.sx = Math.max(1, Math.min(maxStretch(s), (d - 3) / (HALF.square * K * s.s)));
        render(s); nameCheck(s, false);
        if (s.sx >= STRETCH_AT) everRect = true;
      });
      var up = function (e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        drag = null; handle.classList.remove("drag");
        var s = shapes[0], x1 = s.sx < STRETCH_AT ? 1 : Math.min(maxStretch(s), Math.max(1.45, s.sx));
        stretchTo(x1, false).then(function () { busy = false; mark("stretch"); });
      };
      handle.addEventListener("pointerup", up);
      handle.addEventListener("pointercancel", up);
    }

    /* ---------- the question: nothing moves while it is on screen ---------- */
    var ORD = ["أ", "ب"];
    function askNow() {
      if (phase === "found") return;
      phase = "ask"; stopNudge();
      play.hidden = true; msg.hidden = true; found.hidden = true; ask.hidden = false; sayP.hidden = true;
      shapes.forEach(function (s) { s.pill.classList.remove("ex-watch", "ex-same", "ex-new"); });
      opts.innerHTML = "";
      (cfg.options || []).forEach(function (o, i) {
        var b = el("button", "ex-opt", '<span class="ex-l" aria-hidden="true">' + ORD[i] + "</span><span></span>");
        b.type = "button"; b.lastChild.textContent = o;
        b.addEventListener("click", function () { answer(i, b); });
        opts.appendChild(b);
      });
      var h = $(".ex-ask-t"); try { h.focus({ preventScroll: true }); } catch (x) { h.focus(); }
    }
    function answer(i, b) {
      if (phase !== "ask") return;
      Array.prototype.forEach.call(opts.children, function (x) { x.disabled = true; });
      if (i === cfg.answer) right(b); else wrong();
    }
    function wrong() {
      phase = "wrong"; snd("wrong");
      ask.hidden = true; msg.hidden = false; msg.className = "ex-msg";
      msg.textContent = "لنجرّبْ معاً مرّةً أخرى. انظرْ إلى " + (two ? "الاسمين" : "الاسم") + " جيّدًا.";
      wait(1500).then(replay).then(function () { if (phase === "replay") askNow(); });
    }
    function replay() {
      phase = "replay";
      msg.className = "ex-msg ex-cap";
      shapes.forEach(function (s) { s.pill.classList.add("ex-watch"); });
      var chain = Promise.resolve();
      tools.forEach(function (t) {
        chain = chain.then(function () { msg.textContent = (two && TOOL[t].replay2) || TOOL[t].replay; return wait(700); });
        if (t === "size") {
          chain = chain.then(function () { return sizeTo(1.3, true); }).then(function () { return wait(900); })
            .then(function () { return sizeTo(0.62, true); }).then(function () { return wait(900); })
            .then(function () { shapes[0].szi = 0; return sizeTo(1, true); }).then(function () { return wait(700); });
        } else if (t === "stretch") {
          chain = chain.then(function () { return shapes[0].sx > 1.01 ? stretchTo(1, false).then(function () { return wait(600); }) : null; })
            .then(function () { return stretchTo(Math.min(1.62, maxStretch(shapes[0])), true); }).then(function () { return wait(1400); })
            .then(function () { msg.textContent = "نُعيدُه كما كان… انظرْ إلى الاسم!"; return wait(600); })
            .then(function () { return stretchTo(1, true); }).then(function () { return wait(1200); });
        } else {
          chain = chain.then(function () { return DO[t](true); }).then(function () { return wait(900); })
            .then(function () { return DO[t](true); }).then(function () { return wait(900); });
        }
      });
      return chain.then(function () { shapes.forEach(function (s) { s.pill.classList.remove("ex-watch"); }); });
    }
    function right(b) {
      phase = "found"; snd("right"); setTimeout(function () { snd("sparkle"); }, 260);
      b.classList.add("ex-picked");
      sparks(b);
      setTimeout(function () {
        ask.hidden = true; msg.hidden = true; found.hidden = false;
        var go = $(".ex-go"); try { go.focus({ preventScroll: true }); } catch (x) { go.focus(); }
      }, calm() ? 150 : 650);
    }
    function sparks(from) {
      if (calm()) return;
      var r = from.getBoundingClientRect(), c = card.getBoundingClientRect(), x0 = r.left + r.width / 2 - c.left, y0 = r.top + r.height / 2 - c.top;
      for (var i = 0; i < 9; i++) {
        var sp = el("span", "ex-spark", "<i>" + svgI("star", "ex-st") + "</i>"), a = (i / 9) * Math.PI * 2;
        sp.style.left = x0 + "px"; sp.style.top = y0 + "px";
        sp.style.setProperty("--dx", Math.round(Math.cos(a) * (70 + (i % 3) * 22)) + "px");
        sp.style.setProperty("--h", Math.round(-60 - (i % 4) * 16) + "px");
        sp.style.setProperty("--dy", Math.round(Math.sin(a) * 26 + 34) + "px");
        sp.style.animationDelay = sp.firstChild.style.animationDelay = (i % 3) * 40 + "ms";
        card.appendChild(sp);
        setTimeout(function (s) { return function () { s.remove(); }; }(sp), 1200);
      }
    }

    /* ---------- never stuck: after 60 s with no tap, the tools pulse gently ---------- */
    function stopNudge() { clearTimeout(nudgeT); toolsBox.classList.remove("ex-nudge"); if (handle) handle.classList.remove("ex-nudge"); }
    function poke() {
      stopNudge();
      if (phase === "play" && !ready) nudgeT = setTimeout(function () { if (phase === "play" && !ready && !busy) { toolsBox.classList.add("ex-nudge"); if (handle) handle.classList.add("ex-nudge"); } }, 60000);
    }
    card.addEventListener("pointerdown", function () { if (phase === "play") poke(); });
    poke();

    /* ---------- listen (the device's Arabic voice, when it has one) ---------- */
    listen.addEventListener("click", function () {
      var t = phase === "ask" ? (cfg.question + " " + (cfg.options || []).join("، أو ")) : phase === "found" ? cfg.rule : sayP.textContent;
      if (U.say) U.say("", t, true);
    });

    /* ---------- keyboard: Tab stays inside, Escape never closes ---------- */
    function keys(e) {
      if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(card.querySelectorAll("button"), function (b) { return !b.disabled && b.offsetParent !== null; });
      if (!f.length) { e.preventDefault(); return; }
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    }
    window.addEventListener("keydown", keys, true);

    /* ---------- close: «طبّقْ ما اكتشفتَه» ---------- */
    $(".ex-go").addEventListener("click", function () {
      if (phase !== "found") return;
      phase = "closed"; stopNudge(); snd("pop");
      if (U.stopVoice) U.stopVoice();
      window.removeEventListener("keydown", keys, true);
      wrap.classList.add("out");
      setTimeout(function () {
        wrap.remove(); document.body.classList.remove("ex-on"); live = null;
        if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (x) { /* ignore */ } }
        done(true);
      }, calm() ? 0 : 240);
    });

    // the card comes in: a small pull-back, then in with one overshoot; then the first tool takes the focus
    snd("pop");
    if (!calm()) wrap.classList.add("in");
    setTimeout(function () { var b = toolsBox.querySelector("button"); if (b) { try { b.focus({ preventScroll: true }); } catch (x) { b.focus(); } } }, 60);
    // for testing in the browser console
    live.api = { phase: function () { return phase; }, use: use, answer: function (i) { var b = opts.children[i]; if (b) b.click(); },
      names: function () { return shapes.map(function (s) { return s.name; }); }, tried: function () { return Object.keys(tried); },
      stretch: function (x) { var s = shapes[0]; s.sx = x; render(s); nameCheck(s, false); if (x >= STRETCH_AT) everRect = true; } };
    return promise;
  }

  window.Explore = {
    open: open,
    cfg: cfgFor,
    isOpen: function () { return !!live; },
    api: function () { return live && live.api; }
  };
})();
