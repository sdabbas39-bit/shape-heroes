/* Post-build extras: hero pictures + flat shapes. */
(function () {
  var S = window.SITE || {}, ID = S.identity || {}, EMO = ID.emoji || "⭐";
  var INK = "#334155";

  /* ---------- flat shapes ---------- */
  // glyph: [kind, fill, scale, Arabic name]
  var R = "#EF4444", B = "#3B82F6", G = "#22C55E", W = "#FFFFFF";
  var SH = {
    "⚪": ["circle", W, 1, "دائرة"], "🔴": ["circle", R, 1, "دائرة حمراء"],
    "🟢": ["circle", G, 1, "دائرة خضراء"], "🔵": ["circle", B, 1, "دائرة زرقاء"],
    "●": ["circle", INK, .85, "دائرة"],
    "⬛": ["square", INK, 1, "مربع كبير"], "⬜": ["square", W, 1, "مربع كبير"],
    "■": ["square", INK, .85, "مربع"], "◼": ["square", INK, .75, "مربع"],
    "◾": ["square", INK, .58, "مربع صغير"], "◽": ["square", W, .58, "مربع صغير"],
    "▪": ["square", INK, .45, "مربع صغير"],
    "🟥": ["square", R, 1, "مربع أحمر"], "🟦": ["square", B, 1, "مربع أزرق"],
    "🔷": ["diamond", B, 1, "شكل أزرق"],
    "🔺": ["triUp", R, 1, "مثلث أحمر"], "🔻": ["triDown", R, 1, "مثلث أحمر مقلوب"],
    "▲": ["triUp", INK, 1, "مثلث"], "▼": ["triDown", INK, 1, "مثلث مقلوب"],
    "◀": ["triLeft", INK, 1, "مثلث"], "▶": ["triRight", INK, 1, "مثلث"],
    "▬": ["rectH", INK, 1, "مستطيل"], "▮": ["rectV", INK, 1, "مستطيل"],
    "▭": ["rectH", W, 1, "مستطيل"],
    "⬡": ["hexagon", W, 1, "شكل سداسي"], "⏢": ["trapezoid", W, 1, "شبه منحرف"],
    "▱": ["parallelogram", W, 1, "متوازي أضلاع"],
    "✓": ["check", "none", 1, "صح"]
  };
  function geo(kind, s) {
    var c = 12, k = function (v) { return (c + (v - c) * s).toFixed(2); };
    var pts = function (a) { return '<polygon points="' + a.map(function (p) { return k(p[0]) + "," + k(p[1]); }).join(" ") + '"/>'; };
    switch (kind) {
      case "circle": return '<circle cx="12" cy="12" r="' + (10 * s).toFixed(2) + '"/>';
      case "square": return pts([[3, 3], [21, 3], [21, 21], [3, 21]]);
      case "diamond": return pts([[12, 1.5], [22.5, 12], [12, 22.5], [1.5, 12]]);
      case "triUp": return pts([[12, 2.5], [22.5, 20.5], [1.5, 20.5]]);
      case "triDown": return pts([[1.5, 3.5], [22.5, 3.5], [12, 21.5]]);
      case "triLeft": return pts([[21, 1.5], [21, 22.5], [3, 12]]);
      case "triRight": return pts([[3, 1.5], [3, 22.5], [21, 12]]);
      case "rectH": return pts([[1, 6.5], [23, 6.5], [23, 17.5], [1, 17.5]]);
      case "rectV": return pts([[6.5, 1], [17.5, 1], [17.5, 23], [6.5, 23]]);
      case "hexagon": return pts([[6.5, 2.5], [17.5, 2.5], [23, 12], [17.5, 21.5], [6.5, 21.5], [1, 12]]);
      case "trapezoid": return pts([[7, 5], [17, 5], [23, 19], [1, 19]]);
      case "parallelogram": return pts([[7, 5], [23, 5], [17, 19], [1, 19]]);
      case "check": return '<polyline points="4,12.5 10,18 20,6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>';
    }
    return "";
  }
  function shapeSvg(ch) {
    var d = SH[ch], stroke = d[1] === W ? INK : "rgba(15,23,42,.35)";
    return '<svg class="shp" viewBox="0 0 24 24" role="img" aria-label="' + d[3] + '"><g fill="' + d[1] +
      '" stroke="' + stroke + '" stroke-width="1.4" stroke-linejoin="round">' + geo(d[0], d[2]) + "</g></svg>";
  }
  var keys = Object.keys(SH).sort(function (a, b) { return b.length - a.length; });
  var RX = new RegExp("(" + keys.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")️?", "g");
  function shapeText(t) {
    var p = t.parentNode;
    if (!p || /^(SCRIPT|STYLE|TITLE|svg|TEXTAREA)$/i.test(p.nodeName) || p.closest("svg")) return;
    var s = t.nodeValue; RX.lastIndex = 0;
    if (!RX.test(s)) return;
    RX.lastIndex = 0;
    var span = document.createElement("span"); span.className = "shp-run";
    span.innerHTML = s.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; })
      .replace(RX, function (_, ch) { return shapeSvg(ch); });
    p.replaceChild(span, t);
  }
  function shapeTree(n) {
    if (!n) return;
    if (n.nodeType === 3) return shapeText(n);
    if (n.nodeType !== 1) return;
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [], x;
    while ((x = w.nextNode())) list.push(x);
    list.forEach(shapeText);
  }

  /* ---------- hero pictures ---------- */
  var TEAM = ["circle", "triangle", "square", "rectangle", "parallelogram", "hexagon", "trapezoid"];
  var PATH_HERO = { 1: "triangle", 2: "square", 3: "hexagon" };
  var q = new URLSearchParams(location.search);
  var key = q.get("id") || (q.get("path") ? "path" + q.get("path") : "");
  var m = /path(\d)/.exec(key);
  var lead = (m && PATH_HERO[m[1]]) || "circle";
  var turn = 0;
  function src(h) { return "img/heroes/" + h + ".webp"; }
  function resultHero() {
    var n = (document.getElementById("r-name") || {}).textContent || "";
    var hit = (S.paths || []).filter(function (p) { return p.name === n; })[0];
    return (hit && PATH_HERO[hit.n]) || lead;
  }
  function swap(el) {
    if (!el || el.nodeType !== 1 || el.children.length) return;
    if (el.textContent.trim() !== EMO) return;
    var img = new Image();
    var who = /-who$/.test(el.id) ? "circle" : lead;
    img.src = src(el.id === "r-emoji" && document.body.getAttribute("data-mode") === "pretest" ? resultHero() : who);
    img.alt = ""; img.className = "hero-pic"; img.decoding = "async";
    el.textContent = ""; el.appendChild(img); el.classList.add("has-hero");
  }
  function heroTree(n) {
    if (!n || n.nodeType !== 1) return;
    swap(n);
    n.querySelectorAll(".emoji, .rider, [id$='-emoji'], [id$='-who']").forEach(swap);
  }
  function nextRider() {
    var r = document.querySelector("#q-rider .hero-pic");
    if (r) r.src = src(TEAM[(++turn) % TEAM.length]);
  }

  /* ---------- watch the page ---------- */
  var busy = false;
  new MutationObserver(function (list) {
    if (busy) return; busy = true;
    list.forEach(function (x) {
      var t = x.type === "characterData" ? x.target.parentNode : x.target;
      if (t && t.id === "q-count") nextRider();
      swap(t);
      if (x.type === "characterData") shapeText(x.target);
      x.addedNodes.forEach(function (n) { heroTree(n); shapeTree(n); });
    });
    busy = false;
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  heroTree(document.body); shapeTree(document.body);

  /* the team picture under the title of the diagnostic quiz */
  if (document.body.getAttribute("data-mode") === "pretest") {
    var l = document.getElementById("s-lead");
    if (l && !document.querySelector(".team-pic")) {
      var t = new Image();
      t.src = "img/heroes/team.webp"; t.className = "team-pic"; t.decoding = "async";
      t.alt = "أبطال الأشكال الخارقون: الدائرة والمثلث والمربع والمستطيل ومتوازي الأضلاع والشكل السداسي وشبه المنحرف";
      l.parentNode.insertBefore(t, l.nextSibling);
    }
  }
})();
