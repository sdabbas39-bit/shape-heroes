/* story.js : the story of the lesson, «أبطال الأشكال وغيمة النسيان», told by the heroes in every path.
   Story.play(lines, opts) -> Promise: the lines one by one in a speech card at the bottom of the screen
     (the speaker's picture, name and words, the voice clip when the project has one, «التالي» and «تخطَّ القصة»).
     opts.title / opts.kicker: a chapter title card first.  opts.onLine(i, line): a 3D scene moves its camera with the story.
     opts.last: the label of the last button (e.g. «ابدأ التحدي»).  opts.noSkip: no skip button (one short line).
   Story.chapter(key): the chapter's film lines; Story.outro(key): its closing lines.
   Story.page(): story.html?ch=path3 tells a chapter as comic panels, then links to the activity and the assessment.
   Data: window.STORY from story-data.js (tools/site_post.py writes it from project.json → story). */
(function () {
  "use strict";
  var U = window.UI, D = window.STORY;
  if (!U || !D) return;
  var WHO = {
    circle: ["كابتن دائرة", "#F87171"], triangle: ["سَهْم", "#34D399"], square: ["دِرْع", "#A78BFA"], rectangle: ["جِسْر", "#FB923C"],
    parallelogram: ["زَلّاج", "#22D3EE"], hexagon: ["بَنّاء", "#FACC15"], trapezoid: ["قَفّاز", "#F472B6"], cloud: ["غيمة النسيان", "#8B5CF6"]
  };
  var ORD = ["الأول", "الثاني", "الثالث"];
  var CLIPS = {};
  (D.clips || []).forEach(function (c) { CLIPS[c] = 1; });
  function who(line) { return WHO[line.who] ? line.who : "circle"; }
  function pic(w) { return "img/heroes/" + w + ".webp"; }
  function hasClip(line) { return !!(line && line.id && CLIPS[line.id]); }
  function voice(line) { if (hasClip(line)) U.say("audio/" + line.id + ".mp3"); else U.stopVoice(); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // the words come in one after another (whole words: Arabic letters stay joined)
  function words(text) {
    return String(text).split(/\s+/).map(function (w, i) { return '<span style="--i:' + i + '">' + esc(w) + "</span>"; }).join(" ");
  }

  var F = window.FILM || {};
  function calm() { return F.reduced ? F.reduced() : (U.reduced ? U.reduced() : false); }
  function snd(k, a, b) { try { if (U.sfx && U.sfx[k]) U.sfx[k](a, b); } catch (e) { /* silent */ } }
  // cinema bars: story beats only (a chapter or a run of lines), never under a single game line
  var cine = null;
  function bars(on) {
    if (on && !cine) {
      cine = el("div", "sy-cine", "<i></i><i></i>");
      cine.setAttribute("aria-hidden", "true");
      document.body.appendChild(cine);
      void cine.offsetWidth; cine.classList.add("on");
    } else if (!on && cine) {
      var c = cine; cine = null; c.classList.remove("on");
      setTimeout(function () { c.remove(); }, calm() ? 0 : 450);
    }
  }
  var bar = null, busy = null;
  function card() {
    if (bar) return bar;
    bar = el("div", "sy-bar");
    bar.setAttribute("role", "dialog"); bar.setAttribute("aria-label", "القصة");
    bar.innerHTML = '<div class="sy-card"><img class="sy-face" alt=""><div class="sy-body"><p class="sy-name"></p><p class="sy-text" aria-live="polite"></p></div>' +
      '<div class="sy-act"><button class="btn sy-next" type="button"></button><button class="sy-skip" type="button">تخطَّ القصة</button></div></div>';
    document.body.appendChild(bar);
    return bar;
  }
  function titleCard(kicker, title) {
    return new Promise(function (res) {
      var t = el("div", "sy-title", (kicker ? '<p class="sy-kicker">' + esc(kicker) + "</p>" : "") + "<h2>" + esc(title) + "</h2>");
      t.setAttribute("role", "status");
      document.body.appendChild(t);
      bars(true); snd("pop");
      var gone = false;
      function out() { if (gone) return; gone = true; t.classList.add("out"); setTimeout(function () { t.remove(); res(); }, calm() ? 0 : 380); }
      t.addEventListener("click", out);
      setTimeout(out, calm() ? 1400 : 2600);
    });
  }
  function play(lines, opts) {
    opts = opts || {};
    lines = (lines || []).filter(function (l) { return l && l.text; });
    if (!lines.length) return Promise.resolve();
    if (busy) return busy;
    var beat = !!opts.title || lines.length > 1;
    busy = (opts.title ? titleCard(opts.kicker, opts.title) : Promise.resolve()).then(function () {
      return new Promise(function (res) {
        var b = card(), c = b.querySelector(".sy-card"), face = b.querySelector(".sy-face"), name = b.querySelector(".sy-name"),
          text = b.querySelector(".sy-text"), next = b.querySelector(".sy-next"), skip = b.querySelector(".sy-skip"), i = -1;
        if (beat) bars(true);
        b.classList.toggle("calm", calm());
        skip.hidden = !!opts.noSkip || lines.length < 2;
        function show(k) {
          i = k;
          var line = lines[k], w = who(line);
          c.style.setProperty("--who", WHO[w][1]); b.style.setProperty("--who", WHO[w][1]);
          c.classList.toggle("villain", w === "cloud");
          face.src = pic(w);
          name.textContent = WHO[w][0];
          text.innerHTML = words(line.text);
          c.classList.remove("in"); void c.offsetWidth; c.classList.add("in");
          // the shot: a short silence, then the paper page (the villain gets a low whoosh); the music ducks under the voice
          if (F.hush) F.hush(140);
          if (k === 0 && !beat) snd("pop"); else if (w === "cloud") snd("whoosh", 0.5, 0.5); else snd("page");
          next.innerHTML = k === lines.length - 1 ? esc(opts.last || "هيا بنا!") + ' <span aria-hidden="true">←</span>' : 'التالي <span aria-hidden="true">←</span>';
          voice(line);
          if (opts.onLine) { try { opts.onLine(k, line); } catch (e) { /* the story goes on */ } }
          setTimeout(function () { try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); } }, 60);
        }
        function end() {
          next.onclick = skip.onclick = null;
          U.stopVoice();
          b.classList.add("out"); bars(false);
          setTimeout(function () { b.remove(); bar = null; busy = null; res(); }, calm() ? 0 : 300);
        }
        next.onclick = function () { if (i < lines.length - 1) show(i + 1); else end(); };
        skip.onclick = function () { if (opts.onSkip) { try { opts.onSkip(); } catch (e) { /* ignore */ } } end(); };
        b.classList.remove("out");
        show(0);
      });
    });
    return busy;
  }
  function chapterNo(key) {
    var m = /^path(\d)$/.exec(key);
    return m ? "الفصل " + (ORD[+m[1] - 1] || m[1]) : "الفصل الأخير";
  }
  function ch(key) { return (D.chapters || {})[key] || null; }
  function chapter(key, opts) {
    var c = ch(key);
    if (!c) return Promise.resolve();
    opts = opts || {};
    var t = String(c.title || "").split(/:\s*/);
    return play(c.film, { title: t[1] || t[0], kicker: chapterNo(key), onLine: opts.onLine, onSkip: opts.onSkip, last: opts.last });
  }
  function outro(key, opts) {
    var c = ch(key);
    opts = opts || {};
    return c ? play(c.outro, { last: opts.last || "حسنًا", noSkip: true }) : Promise.resolve();
  }

  /* ---------- story.html?ch=path3 : the chapter as comic panels ---------- */
  function page() {
    var root = document.getElementById("story");
    if (!root) return;
    var mb = document.getElementById("mute");
    if (mb && !mb.innerHTML) U.muteButton(mb);
    var key = U.param("ch") || "path1", c = ch(key);
    if (!c) { root.innerHTML = '<div class="card center"><h1>لا توجد قصة بهذا الاسم</h1><p>افتح الرابط من الكتاب كما هو.</p></div>'; return; }
    var t = String(c.title || "").split(/:\s*/);
    document.title = (t[1] || t[0]) + " · " + ((D.book_title) || "");
    var lines = (c.film || []).concat(c.outro || []);
    var h = '<header class="sy-head"><p class="sy-kicker">' + esc(chapterNo(key)) + "</p><h1>" + esc(t[1] || t[0]) + '</h1><p class="lead">' + esc(D.title || "") + "</p></header>";
    h += '<button class="btn block sy-listen" type="button">استمع إلى القصة <span aria-hidden="true">🔊</span></button>';
    h += '<ol class="sy-panels">';
    lines.forEach(function (l, k) {
      var w = who(l);
      h += '<li class="sy-panel' + (w === "cloud" ? " villain" : "") + (k % 2 ? " flip" : "") + '" style="--who:' + WHO[w][1] + ";--k:" + k + '">' +
        '<img src="' + pic(w) + '" alt="' + esc(WHO[w][0]) + '"><div class="sy-bubble"><b>' + esc(WHO[w][0]) + "</b><p>" + esc(l.text) + "</p>" +
        (hasClip(l) ? '<button class="sy-play" type="button" data-k="' + k + '" aria-label="استمع"><span aria-hidden="true">🔊</span></button>' : "") + "</div></li>";
    });
    h += "</ol>";
    var L = (D.links || {})[key] || {};
    h += '<div class="sy-go">';
    if (L.activity) h += '<a class="btn block" href="' + esc(L.activity) + '">' + esc(L.activity_label || "ابدأ النشاط") + ' <span aria-hidden="true">←</span></a>';
    if (L.assessment) h += '<a class="btn ghost block" href="' + esc(L.assessment) + '">ابدأ التقييم <span aria-hidden="true">←</span></a>';
    h += "</div>";
    root.innerHTML = h;
    root.querySelectorAll(".sy-play").forEach(function (b) { b.addEventListener("click", function () { voice(lines[+b.getAttribute("data-k")]); }); });
    root.querySelector(".sy-listen").addEventListener("click", function () { play(lines, { last: "انتهت القصة" }); });
  }

  window.Story = { play: play, chapter: chapter, outro: outro, line: function (l, opts) { return play([l], opts || { noSkip: true }); }, page: page, who: WHO, data: D };
  if (document.getElementById("story")) page();
})();
