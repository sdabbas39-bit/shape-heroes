/* wins.js : win effects for the pretest and the assessments (quiz pages), directed on the film kit (film.js).
   - a right answer: stars fly out of the button on arcs and the chosen button settles (after it is picked, never before);
   - three, five or eight right answers in a row: a small streak badge flies up;
   - the result: the heroes parade and jump in turn above the score (crouch, stretch, landing squash, one bounce);
   - assessments only: a battle strip above the question. Each right answer, the next hero crouches, throws a star on an arc
     at «غيمة النسيان» (whoosh, then a soft thud on the hit); her strength = the pass mark of the assessment, so the cloud is
     beaten exactly when the pupil reaches the criterion.
     A wrong answer: the cloud goes soft grey and the strip shakes a little (no red); nothing is taken away
     (the pretest has no battle: it is a diagnosis).
   The question and the answer buttons never move while the pupil reads and chooses.
   Nothing here changes the scoring or the feedback (the chime / knock / fanfare come from quiz.js); with reduced motion only the streak badge text is shown.
   quiz.js calls WINS.parade() (a line added by tools/site_post.py). Copied into site/ by tools/site_post.py. */
(function () {
  "use strict";
  var U = window.UI || {};
  var F = window.FILM || null;
  var IDS = ["circle", "triangle", "square", "rectangle", "parallelogram", "hexagon", "trapezoid"];
  var COLORS = ["#F87171", "#34D399", "#A78BFA", "#FB923C", "#22D3EE", "#FACC15", "#F472B6"];
  function reduced() { return F ? F.reduced() : (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function ar(n) { return U.ar ? U.ar(n) : String(n); }
  function snd(k, a) { try { if (U.sfx && U.sfx[k]) U.sfx[k](a); } catch (e) { /* silent */ } }
  var streak = 0;

  /* a star flies from a to b on a parabola (apex h above the straight line), shrinking and fading near the end */
  function fly(el, a, b, h, ms, spin, done) {
    if (!F) { if (done) done(); return; }
    F.tween(ms, function (p) {
      var q = F.arc(a, b, h, p < 1 ? F.ease.outCubic(p) * 0.35 + p * 0.65 : 1);
      var sc = (0.4 + 0.9 * Math.min(1, p * 3)) * (1 - 0.35 * Math.max(0, p - 0.6) / 0.4);
      el.style.transform = "translate(" + q.x + "px," + q.y + "px) translate(-50%,-50%) scale(" + sc.toFixed(3) + ") rotate(" + (spin * p) + "deg)";
      el.style.opacity = p > 0.7 ? String(Math.max(0, 1 - (p - 0.7) / 0.3)) : "1";
    }, done);
  }
  function burst(el) {
    if (reduced()) return;
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var i = 0; i < 12; i++) {
      var s = document.createElement("span");
      s.className = "w-star"; s.textContent = "★";
      var side = (i % 2 ? 1 : -1) * (0.35 + Math.random() * 0.65), d = 70 + Math.random() * 90, h = 70 + Math.random() * 70;
      s.style.color = COLORS[i % COLORS.length];
      s.style.fontSize = 14 + Math.random() * 12 + "px";
      s.style.opacity = "0";
      document.body.appendChild(s);
      fly(s, { x: x, y: y }, { x: x + side * d * 1.4, y: y + 40 + Math.random() * 50 }, h, 700 + Math.random() * 300, (side > 0 ? 1 : -1) * 160,
        (function (s) { return function () { s.remove(); }; })(s));
    }
    el.classList.remove("w-pop"); void el.offsetWidth; el.classList.add("w-pop");
  }
  function streakBadge(n, el) {
    var b = document.createElement("div");
    b.className = "w-streak"; b.setAttribute("role", "status");
    b.textContent = "🔥 " + ar(n) + " إجابات صحيحة متتالية!";
    var r = el.getBoundingClientRect();
    b.style.top = Math.max(70, r.top - 20) + "px";
    document.body.appendChild(b);
    snd("pop");
    setTimeout(function () { b.remove(); }, 1900);
  }
  /* ---------- the battle strip (assessment pages) ---------- */
  var A = null;
  function passMark(id, total) { return ({ goal: 5 })[id] || Math.ceil(total * 0.6); }   // the same rule as quiz.js
  function arena() {
    if (document.body.getAttribute("data-mode") === "pretest" || !U.data) return null;
    var id = ((U.param && U.param("id")) || "goal").toLowerCase(), set = (U.data.assessments || {})[id], card = document.getElementById("q-card");
    if (!set || !card) return null;
    var old = document.querySelector(".w-arena"); if (old) old.remove();
    A = { hp: passMark(id, set.questions.length), shot: 0 };
    A.max = A.hp;
    var box = document.createElement("div"); box.className = "w-arena";
    box.innerHTML = '<img class="w-me" alt="" src="img/heroes/circle.webp">' +
      '<div class="w-lane"><b class="w-title">غيمة النسيان</b><span class="w-hp" aria-hidden="true"></span><span class="w-note"></span></div>' +
      '<img class="w-foe" alt="" src="img/heroes/cloud.webp">';
    box.setAttribute("role", "status");
    var hp = box.querySelector(".w-hp");
    for (var i = 0; i < A.max; i++) hp.appendChild(document.createElement("i"));
    card.parentNode.insertBefore(box, card);
    A.box = box; A.me = box.querySelector(".w-me"); A.foe = box.querySelector(".w-foe");
    paint();
    return A;
  }
  function paint() {
    var is = A.box.querySelectorAll(".w-hp i");
    for (var k = 0; k < is.length; k++) is[k].classList.toggle("gone", k >= A.hp);
    var need = A.hp === 1 ? "إجابة صحيحة واحدة" : A.hp === 2 ? "إجابتين صحيحتين" : ar(A.hp) + (A.hp <= 10 ? " إجابات صحيحة" : " إجابة صحيحة");
    A.box.querySelector(".w-note").textContent = A.hp ? "أجب " + need + " لتهزمها!" : "هزمتَها! أكمل الأسئلة.";
    A.box.setAttribute("aria-label", A.hp ? "قوة غيمة النسيان " + ar(A.hp) + " من " + ar(A.max) : "هُزمت غيمة النسيان");
  }
  function again(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function hit() {
    if (!A || !A.box.isConnected) return;
    var id = IDS[A.shot % IDS.length], color = COLORS[A.shot % IDS.length]; A.shot += 1;
    A.me.src = "img/heroes/" + id + ".webp";
    var done = function () {
      if (A.hp > 0) {
        A.hp -= 1; paint(); again(A.foe, "w-hit"); snd("thud", 0.7);
        if (A.hp === 0) { again(A.foe, "w-beaten"); A.box.classList.add("won"); A.box.querySelector(".w-title").textContent = "هُزمت غيمة النسيان! 🎉"; snd("sparkle"); }
      } else again(A.foe, "w-hit");
    };
    if (reduced() || !F || !A.foe.isConnected || A.box.classList.contains("won")) { done(); return; }
    again(A.me, "w-throw");   // anticipation: the hero crouches (0.2 s), then stretches into the throw
    var r1 = A.me.getBoundingClientRect(), r2 = A.foe.getBoundingClientRect();
    var s = document.createElement("span"); s.className = "w-bolt"; s.textContent = "★"; s.style.color = color; s.style.opacity = "0";
    document.body.appendChild(s);
    var a = { x: r1.left + r1.width / 2, y: r1.top + r1.height * 0.4 }, b = { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 };
    setTimeout(function () {
      if (!A || !A.box.isConnected) { s.remove(); return; }
      snd("whoosh", 1.3);
      fly(s, a, b, 46, 520, 360, function () { s.remove(); done(); });
    }, 200);
  }
  function miss() {   // soft grey and a small shake; no red
    if (A && A.box.isConnected && A.hp > 0) { again(A.foe, "w-laugh"); again(A.box, "w-shake"); }
  }

  // after quiz.js has marked the chosen answer
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (t && t.closest("#go, #again")) { streak = 0; setTimeout(arena, 0); return; }
    var b = t && t.closest("#options button");
    if (!b) return;
    setTimeout(function () {
      if (b.classList.contains("right")) {
        streak += 1; burst(b); hit();
        if (streak === 3 || streak === 5 || streak === 8) streakBadge(streak, b);
      } else if (b.classList.contains("wrong")) { streak = 0; miss(); }
    }, 20);
  }, true);

  /* the heroes parade above the result card */
  function parade() {
    var card = document.getElementById("r-path");
    if (!card || document.querySelector(".w-parade")) return;
    var row = document.createElement("div");
    row.className = "w-parade"; row.setAttribute("aria-hidden", "true");
    IDS.forEach(function (id, i) {
      var img = document.createElement("img");
      img.src = "img/heroes/" + id + ".webp"; img.alt = ""; img.style.animationDelay = (0.25 + i * 0.16) + "s";
      row.appendChild(img);
    });
    card.parentNode.insertBefore(row, card);
    if (!reduced()) setTimeout(function () { snd("sparkle"); }, 650);
  }
  window.WINS = { parade: parade };
})();
