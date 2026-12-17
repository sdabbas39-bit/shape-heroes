/* «فلم ستوديو» kit — one sound per meaning and one motion grammar for every page (see DIRECTION.md).
   Loaded right after common.js on every site page (tools/site_post.py). No files, no libraries: Web Audio + maths.

   (U = window.UI, the helpers of common.js.)
   Sound (all made in the browser; follows the site's mute button; pauses while the tab is hidden):
     U.sfx.right()  — the C-E-G chime family (right / found the name)      FILM.sfx.right()
     U.sfx.wrong()  — a soft wood knock (never a buzzer)                   FILM.sfx.wrong()
     U.sfx.drop()   — a soft landing thud                                  FILM.sfx.thud(w)
     U.sfx.win()    — a short fanfare (level / task done)                   FILM.sfx.done()
     FILM.sfx.whoosh(speed, dur) — flight; pitch follows speed (0.5 slow … 2 fast)
     FILM.sfx.sparkle()  — a reveal / found          FILM.sfx.pop()  — something appears
     FILM.sfx.page()     — a paper page              FILM.sfx.step() — a soft footstep
   Music rule: voice is always on top. Every music loop multiplies its volume by FILM.musicLevel():
     1 normally · 0.4 (≈ −8 dB) while any voice clip or the device voice is speaking · 0.06 during FILM.hush(ms)
     (FILM.hush(300) = the near-silence before a shape's name is said).
   Motion: FILM.ease.* (outCubic, inCubic, inOutCubic, outBack(p, s), settle(p) = 6 % overshoot + one small bounce),
     FILM.arc(a, b, h, p) — a point on a parabola from a to b with apex height h (objects {x,y[,z]}),
     FILM.tween(ms, fn(p), done) — requestAnimationFrame tween (instant when reduced motion is on),
     FILM.reduced() — true when the device asks for reduced motion (flights become fades, no camera moves). */
(function () {
  "use strict";
  var U = window.UI || {};
  var muted = function () { return U.isMuted ? U.isMuted() : false; };
  var ctx = null, bus = null, nbuf = null;

  function ac() {
    if (muted()) return null;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        bus = ctx.createGain(); bus.gain.value = 0.9;
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        bus.connect(comp); comp.connect(ctx.destination);
        document.addEventListener("visibilitychange", function () { if (document.hidden) ctx.suspend(); else if (!muted()) ctx.resume(); });
      }
      if (ctx.state === "suspended" && !document.hidden) ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function osc(type, f, t, a, peak, d, f2) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    env(g, t, a, peak, d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + 0.05);
  }
  function noise(t, type, f, q, peak, a, d, f2) {
    if (!nbuf) {
      var n = ctx.sampleRate * 1.5, dd; nbuf = ctx.createBuffer(1, n, ctx.sampleRate); dd = nbuf.getChannelData(0);
      for (var i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = nbuf; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q;
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    env(g, t, a, peak, d); s.connect(b); b.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.8); s.stop(t + a + d + 0.05);
    return b;
  }
  function bell(m, t, peak, d) {
    var f = hz(m);
    osc("sine", f, t, 0.006, peak, d); osc("sine", f * 2.01, t, 0.004, peak * 0.22, d * 0.45); osc("triangle", f, t, 0.004, peak * 0.2, 0.08);
  }

  var sfx = {
    right: function () { if (!ac()) return; var t = ctx.currentTime; [72, 76, 79].forEach(function (m, i) { bell(m + 12, t + i * 0.07, 0.16, 0.42); }); bell(96, t + 0.24, 0.05, 0.3); },
    wrong: function () {
      if (!ac()) return; var t = ctx.currentTime;
      [0, 0.13].forEach(function (k, i) { noise(t + k, "bandpass", 950 - i * 120, 5, 0.22, 0.003, 0.06); osc("sine", 200 - i * 25, t + k, 0.003, 0.16, 0.09, 140 - i * 15); });
    },
    thud: function (w) { if (!ac()) return; var t = ctx.currentTime, k = w || 1; osc("sine", 130, t, 0.004, 0.22 * k, 0.16, 50); noise(t, "lowpass", 320, 0.7, 0.12 * k, 0.003, 0.07); },
    done: function () {
      if (!ac()) return; var t = ctx.currentTime;
      [72, 76, 79].forEach(function (m, i) { bell(m, t + i * 0.11, 0.15, 0.3); osc("triangle", hz(m - 12), t + i * 0.11, 0.01, 0.05, 0.2); });
      [84, 88, 91].forEach(function (m) { bell(m, t + 0.36, 0.1, 0.75); });
      osc("triangle", hz(60), t + 0.36, 0.02, 0.09, 0.7);
    },
    whoosh: function (speed, dur) {
      if (!ac()) return; var t = ctx.currentTime, v = Math.max(0.3, Math.min(2.2, speed || 1)), d = dur || 0.38;
      var b = noise(t, "bandpass", 300 + 200 * v, 1.4, 0.18 + 0.06 * v, d * 0.55, d * 0.45);
      b.frequency.exponentialRampToValueAtTime(900 + 900 * v, t + d * 0.55); b.frequency.exponentialRampToValueAtTime(500 + 200 * v, t + d);
    },
    sparkle: function () { if (!ac()) return; var t = ctx.currentTime; for (var i = 0; i < 6; i++) osc("sine", 2100 + i * 260 + Math.random() * 200, t + i * 0.045, 0.003, 0.05, 0.16); },
    pop: function () { if (!ac()) return; var t = ctx.currentTime; osc("sine", 520, t, 0.004, 0.14, 0.07, 1150); },
    page: function () { if (!ac()) return; var t = ctx.currentTime; noise(t, "highpass", 1800, 0.6, 0.09, 0.03, 0.16, 4200); noise(t + 0.06, "bandpass", 3000, 1, 0.05, 0.01, 0.08); },
    step: function () { if (!ac()) return; var t = ctx.currentTime; noise(t, "bandpass", 700 + Math.random() * 500, 1.1, 0.16, 0.003, 0.05); osc("sine", 110 + Math.random() * 30, t, 0.003, 0.08, 0.05); }
  };
  // every page keeps calling U.sfx.right/wrong/drop/win — now they are the film's sounds
  U.sfx = U.sfx || {};
  U.sfx.right = sfx.right; U.sfx.wrong = sfx.wrong; U.sfx.drop = function () { sfx.thud(0.8); }; U.sfx.win = sfx.done;
  ["whoosh", "sparkle", "pop", "page", "step", "thud"].forEach(function (k) { U.sfx[k] = sfx[k]; });

  /* ---------- voice on top: know when any voice is playing ---------- */
  var playing = new Set(), hushUntil = 0;
  try {
    var play0 = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      var el = this;
      if (!el.__film) {
        el.__film = 1;
        ["pause", "ended", "emptied", "error"].forEach(function (ev) { el.addEventListener(ev, function () { playing.delete(el); }); });
        el.addEventListener("playing", function () { playing.add(el); });
      }
      return play0.apply(el, arguments);
    };
  } catch (e) { /* old browser: no ducking */ }
  function voiceOn() {
    var on = false;
    playing.forEach(function (el) { if (!el.paused && !el.ended && !(el.duration < 1.2)) on = true; });
    return on || !!(window.speechSynthesis && speechSynthesis.speaking);
  }

  /* ---------- motion ---------- */
  var ease = {
    outCubic: function (p) { return 1 - Math.pow(1 - p, 3); },
    inCubic: function (p) { return p * p * p; },
    inOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    outBack: function (p, s) { s = s == null ? 1.4 : s; var c3 = s + 1; return 1 + c3 * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); },
    settle: function (p) {   // 0 → 1.06 at 55 % → 0.985 at 80 % → 1
      if (p < 0.55) return 1.06 * ease.outCubic(p / 0.55);
      if (p < 0.8) return 1.06 - 0.075 * ease.inOutCubic((p - 0.55) / 0.25);
      return 0.985 + 0.015 * ease.inOutCubic((p - 0.8) / 0.2);
    }
  };
  function reduced() { return U.reduced ? U.reduced() : (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function arc(a, b, h, p) {
    var o = {}; ["x", "y", "z"].forEach(function (k) { if (a[k] != null) o[k] = a[k] + (b[k] - a[k]) * p; });
    o.y += (o.z != null ? 1 : -1) * h * 4 * p * (1 - p);   // 3D: up is +y · screen: up is −y
    return o;
  }
  function tween(ms, fn, done) {
    if (reduced() || !ms) { fn(1); if (done) done(); return { stop: function () {} }; }
    var t0 = performance.now(), live = true;
    (function f(now) {
      if (!live) return;
      var p = Math.min(1, (now - t0) / ms); fn(p);
      if (p < 1) requestAnimationFrame(f); else if (done) done();
    })(t0);
    return { stop: function () { live = false; } };
  }

  window.FILM = {
    sfx: sfx, ease: ease, arc: arc, tween: tween, reduced: reduced, voiceOn: voiceOn,
    hush: function (ms) { hushUntil = performance.now() + (ms || 300); },
    musicLevel: function () { return performance.now() < hushUntil ? 0.06 : voiceOn() ? 0.4 : 1; }
  };
})();
