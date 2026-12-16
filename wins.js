/* wins.js : win effects for the pretest and the assessments (quiz pages).
   - a right answer: stars burst out of the button and the button pops;
   - three or five right answers in a row: a small streak badge flies up;
   - the result: the heroes parade and jump in turn above the score (pass, or the pretest at the end);
   - assessments only: a battle strip above the question. Each right answer, the next hero throws a star at «غيمة النسيان»;
     her strength = the pass mark of the assessment, so the cloud is beaten exactly when the pupil reaches the criterion.
     A wrong answer makes her wobble; nothing is taken away (the pretest has no battle: it is a diagnosis).
   Nothing here changes the scoring or the feedback; with reduced motion only the streak badge text is shown.
   quiz.js calls WINS.parade() (a line added by tools/site_post.py). Copied into site/ by tools/site_post.py. */
(function () {
  "use strict";
  var U = window.UI || {};
  var IDS = ["circle", "triangle", "square", "rectangle", "parallelogram", "hexagon", "trapezoid"];
  var COLORS = ["#F87171", "#34D399", "#A78BFA", "#FB923C", "#22D3EE", "#FACC15", "#F472B6"];
  function reduced() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function ar(n) { return U.ar ? U.ar(n) : String(n); }
  var streak = 0;

  function burst(el) {
    if (reduced()) return;
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var i = 0; i < 14; i++) {
      var s = document.createElement("span");
      s.className = "w-star"; s.textContent = "★";
      var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.color = COLORS[i % COLORS.length];
      s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d - 30 + "px");
      s.style.fontSize = 14 + Math.random() * 14 + "px";
      document.body.appendChild(s);
      (function (s) { setTimeout(function () { s.remove(); }, 950); })(s);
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
    A.me.src = "img/heroes/" + id + ".webp"; again(A.me, "w-throw");
    var done = function () {
      if (A.hp > 0) {
        A.hp -= 1; paint(); again(A.foe, "w-hit");
        if (A.hp === 0) { again(A.foe, "w-beaten"); A.box.classList.add("won"); A.box.querySelector(".w-title").textContent = "هُزمت غيمة النسيان! 🎉"; }
      } else again(A.foe, "w-hit");
    };
    if (reduced() || !A.foe.isConnected || A.box.classList.contains("won")) { done(); return; }
    var r1 = A.me.getBoundingClientRect(), r2 = A.foe.getBoundingClientRect();
    var s = document.createElement("span"); s.className = "w-bolt"; s.textContent = "★"; s.style.color = color;
    s.style.left = r1.left + r1.width / 2 + "px"; s.style.top = r1.top + r1.height / 2 + "px";
    s.style.setProperty("--dx", (r2.left + r2.width / 2) - (r1.left + r1.width / 2) + "px");
    s.style.setProperty("--dy", (r2.top + r2.height / 2) - (r1.top + r1.height / 2) + "px");
    document.body.appendChild(s);
    setTimeout(function () { s.remove(); done(); }, 560);
  }
  function miss() { if (A && A.box.isConnected && A.hp > 0) again(A.foe, "w-laugh"); }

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
  }
  window.WINS = { parade: parade };
})();
