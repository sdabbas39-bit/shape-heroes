/* tour-school.js : path 2 = «الأبطال في مدرستي». The place is a real-looking classroom built only from code in Blender
   (tools/blender/school360.py, 8 layers: blockout → model → colour → texture → material → sky → sun → air) and rendered as
   one 360° picture (img/school360.jpg) around the pupil. Loaded before tour-heroes.js, which asks it for the room:
   - the picture sits on a big sphere around the eye; the hills, trees and sky of the tour are removed;
   - the cloud's grey works on the picture itself: each station's slice of the room turns grey, and comes back in colour
     when its station is answered (a shader: slice = the station whose direction is nearest);
   - light for the live heroes (sky + the sun from the big window) and a soft shadow under each one;
   - the 3D points of the real objects (the chalk dots on the board, the cards on the cork board, the teacher's book)
     come from img/school360.json (Blender coordinates, turned here into the page's: x, z, -y).
   ?hq=1 shows the old heroes' HQ. Copied into site/ by tools/site_post.py (project-local). */
(function () {
  "use strict";
  var U = window.UI;
  if (!U || U.param("hq") === "1" || U.param("flat") === "1") return;
  var S = window.SCHOOL360 = { on: true, img: "img/school360.jpg", anchors: null };
  function v3(a) { return a ? [a[0], a[2], -a[1]] : null; }      // Blender (x, y, z up) → page (x, y up, -z ahead)
  S.ready = fetch("img/school360.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (a) {
    var o = {};
    Object.keys(a).forEach(function (k) { o[k] = Array.isArray(a[k]) && a[k].length === 3 && typeof a[k][0] === "number" ? v3(a[k]) : a[k]; });
    S.anchors = o; return o;
  }).catch(function () { S.anchors = {}; return {}; });

  var VS = "varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  var FS = [
    "uniform sampler2D map; uniform float g[6]; varying vec3 vDir;",
    "void main() {",
    "  vec3 d = normalize(vDir);",
    // Blender's equirectangular camera looked along +Y (= ahead here, -z); right = +x; up = +y
    "  float lon = atan(d.x, -d.z), lat = asin(clamp(d.y, -1.0, 1.0));",
    "  vec2 uv = vec2(0.5 + lon / 6.2831853, 0.5 + lat / 3.1415927);",
    // no seam where the picture's two ends meet: take the gradients from the coordinate that does not jump there
    "  vec2 uvB = vec2(fract(uv.x + 0.5), uv.y);",
    "  vec2 dx = dFdx(uv), dy = dFdy(uv), dxB = dFdx(uvB), dyB = dFdy(uvB);",
    "  if (dot(dx, dx) + dot(dy, dy) > dot(dxB, dxB) + dot(dyB, dyB)) { dx = dxB; dy = dyB; }",
    "  vec3 c = textureGrad(map, uv, dx, dy).rgb;",
    // the station slice: station k sits at angle -k·60°
    "  float s = -lon / 1.0471976; float k0 = floor(s); float t = s - k0;",
    "  int ka = int(mod(k0, 6.0)), kb = int(mod(k0 + 1.0, 6.0));",
    "  float ga = 0.0, gb = 0.0;",
    "  for (int i = 0; i < 6; i++) { if (i == ka) ga = g[i]; if (i == kb) gb = g[i]; }",
    "  float gr = mix(ga, gb, smoothstep(0.4, 0.6, t));",
    "  float l = dot(c, vec3(0.299, 0.587, 0.114));",
    "  c = mix(c, vec3(l) * vec3(0.95, 0.97, 1.03) * 0.92 + 0.05, gr * 0.9);",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"].join("\n");

  S.build = function (sc, T, total) {
    var EYE = 1.6;
    // no hills, trees, sky dome or fog from the tour: the room is the picture
    var env = sc.querySelector("[environment]");
    if (env && env.parentNode) env.parentNode.removeChild(env);
    sc.removeAttribute("fog");
    if (sc.object3D.fog) sc.object3D.fog = null;
    var tex = new T.TextureLoader().load(S.img);
    tex.colorSpace = T.NoColorSpace || "";            // the picture is already in screen colours: draw it as it is
    tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
    var g = [0, 0, 0, 0, 0, 0];
    var mat = new T.ShaderMaterial({ uniforms: { map: { value: tex }, g: { value: g } }, vertexShader: VS, fragmentShader: FS,
      side: T.BackSide, depthWrite: false, depthTest: false });
    var dome = new T.Mesh(new T.SphereGeometry(40, 96, 48), mat);
    dome.position.set(0, EYE, 0); dome.renderOrder = -100; dome.frustumCulled = false;
    sc.object3D.add(dome);
    // light for the live heroes: soft room light + the sun from the big window on the left
    var hemi = new T.HemisphereLight(0xFFFFFF, 0xD8CDBA, 1.6); sc.object3D.add(hemi);
    var sun = new T.DirectionalLight(0xFFF0D8, 2.0); sun.position.set(-7.8, 5.8, -2.2); sun.target.position.set(0, 0, 0);
    sc.object3D.add(sun); sc.object3D.add(sun.target);
    var shTex = (function () {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var x = c.getContext("2d"), r = x.createRadialGradient(64, 64, 4, 64, 64, 62);
      r.addColorStop(0, "rgba(40,32,24,.55)"); r.addColorStop(0.55, "rgba(40,32,24,.25)"); r.addColorStop(1, "rgba(40,32,24,0)");
      x.fillStyle = r; x.fillRect(0, 0, 128, 128);
      return new T.CanvasTexture(c);
    })();
    var api = {
      dome: dome,
      grey: function (arr) { for (var i = 0; i < 6; i++) g[i] = arr[i] || 0; },
      shadow: function () {
        var m = new T.Mesh(new T.PlaneGeometry(0.95, 0.62), new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(0.12, 0.012, 0); m.renderOrder = 1;
        return m;
      },
      book: function () { return S.anchors && S.anchors.book ? new T.Vector3(S.anchors.book[0], S.anchors.book[1], S.anchors.book[2]) : null; }
    };
    S.api = api;

    /* ---- the station badges float higher, so the real things of the room (board, cork board, door…) stay in sight ---- */
    var lift = setInterval(function () {
      var fs = document.querySelectorAll("[station-badge]");
      if (!fs.length || !fs[0].getObject3D("mesh")) return;
      clearInterval(lift);
      Array.prototype.forEach.call(fs, function (f) {
        var m = f.getObject3D("mesh"); m.position.y = 1.2; m.scale.setScalar(0.62);
        Array.prototype.forEach.call(f.parentNode.children, function (c) { if (c.tagName === "A-CYLINDER") c.setAttribute("visible", false); });
      });
    }, 200);

    /* ---- tasks by hand on the real things of the room: join the dots on the board, count the squares on the cork board ---- */
    var RAY = new T.Raycaster(), live = null, solved = {}, temp = [], keep = [], anim = [];
    function vec(a) { return new T.Vector3(a[0], a[1], a[2]); }
    function toEye(p, d) { return p.clone().add(new T.Vector3(0, EYE, 0).sub(p).normalize().multiplyScalar(d)); }
    function sprite(cv, size) {
      var tx = new T.CanvasTexture(cv); if ("colorSpace" in tx) tx.colorSpace = T.SRGBColorSpace;
      var m = new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false }); m.toneMapped = false;
      var s = new T.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = 7; return s;
    }
    function canvas(draw) { var c = document.createElement("canvas"); c.width = c.height = 128; draw(c.getContext("2d")); return c; }
    function ringCv(fill) {
      return canvas(function (g) {
        g.lineWidth = 12; g.strokeStyle = "#FFC21A"; g.shadowColor = "rgba(255,194,26,.9)"; g.shadowBlur = 16;
        g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke();
        if (fill) { g.fillStyle = "rgba(255,194,26,.85)"; g.beginPath(); g.arc(64, 64, 22, 0, 7); g.fill(); }
      });
    }
    function bubbleCv(txt, bg, fg, head) {
      return canvas(function (g) {
        g.fillStyle = bg; g.strokeStyle = "#1B2A5E"; g.lineWidth = 8;
        g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.stroke();
        g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 66px " + head; g.fillText(txt, 64, 70);
      });
    }
    function chalkCv() {
      var c = document.createElement("canvas"); c.width = 256; c.height = 16; var g = c.getContext("2d");
      for (var i = 0; i < 900; i++) { g.fillStyle = "rgba(250,250,245," + (0.35 + Math.random() * 0.6).toFixed(2) + ")"; g.fillRect(Math.random() * 256, 2 + Math.random() * 12, 2 + Math.random() * 3, 1 + Math.random() * 2); }
      return c;
    }
    function texOf(cv) { var t = new T.CanvasTexture(cv); if ("colorSpace" in t) t.colorSpace = T.SRGBColorSpace; return t; }
    function shapeCv(kind, on) {            // a cork-board card: a blue square or a red triangle, on a white card
      return canvas(function (g) {
        g.save(); if (on) { g.shadowColor = "rgba(255,194,26,1)"; g.shadowBlur = 22; }
        g.fillStyle = "#fff"; g.strokeStyle = on ? "#FFC21A" : "#1B2A5E"; g.lineWidth = on ? 10 : 6;
        g.beginPath(); g.roundRect ? g.roundRect(10, 10, 108, 108, 18) : g.rect(10, 10, 108, 108); g.fill(); g.stroke(); g.restore();
        g.strokeStyle = "#1B2A5E"; g.lineWidth = 5; g.lineJoin = "round";
        if (kind === "triangle") { g.fillStyle = "#EF4444"; g.beginPath(); g.moveTo(64, 26); g.lineTo(102, 98); g.lineTo(26, 98); g.closePath(); }
        else { g.fillStyle = "#2563EB"; g.beginPath(); g.rect(30, 30, 68, 68); }
        g.fill(); g.stroke();
      });
    }
    var chalkTex = new T.CanvasTexture(chalkCv()); if ("colorSpace" in chalkTex) chalkTex.colorSpace = T.SRGBColorSpace;
    function chalk(a, b, list) {            // a chalk line drawn on the board (front wall: the board faces the pupil, +z)
      var d = b.clone().sub(a), len = Math.hypot(d.x, d.y), geo = new T.PlaneGeometry(1, 0.045); geo.translate(0.5, 0, 0);
      var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: chalkTex, transparent: true, depthWrite: false, toneMapped: false }));
      m.position.copy(a); m.position.z += 0.012; m.rotation.z = Math.atan2(d.y, d.x); m.scale.x = 0.001; m.renderOrder = 6;
      sc.object3D.add(m); list.push(m);
      anim.push({ t0: performance.now(), dur: 320, f: function (u) { m.scale.x = Math.max(0.001, len * u); } });
    }
    function clear(list) { list.splice(0).forEach(function (o) { if (o.parent) o.parent.remove(o); }); }
    function target(p, size) {
      var s = sprite(ringCv(false), size); s.position.copy(toEye(p, 0.06)); s.userData.size = size;
      sc.object3D.add(s); temp.push(s); return s;
    }
    function lit(s) { s.material.map = new T.CanvasTexture(ringCv(true)); if ("colorSpace" in s.material.map) s.material.map.colorSpace = T.SRGBColorSpace; s.userData.on = true; }
    function pop(p, txt, bg, fg, head, ms) {
      var b = sprite(bubbleCv(txt, bg, fg, head), 0.3); b.position.copy(toEye(p, 0.12)); b.position.y += 0.24;
      sc.object3D.add(b); temp.push(b); b.scale.set(0.001, 0.001, 1);
      anim.push({ t0: performance.now(), dur: 260, f: function (u) { var e = 0.3 * (1 + 0.25 * Math.sin(Math.PI * u)); b.scale.set(Math.max(0.001, e * u), Math.max(0.001, e * u), 1); } });
      if (ms) setTimeout(function () { var i = temp.indexOf(b); if (i >= 0) temp.splice(i, 1); if (b.parent) b.parent.remove(b); }, ms);
      return b;
    }
    function done(k, ctx, msg) {
      solved[k] = 1; live = null;
      setTimeout(function () { clear(temp); ctx.tip.textContent = msg; ctx.ready(); }, 900);
    }
    var lines = [];
    S.task = function (k, ctx) {
      var A = S.anchors || {};
      if (solved[k]) return false;
      if (k === 0 && A.dot0 && A.dot1 && A.dot2) {
        var pts = [vec(A.dot0), vec(A.dot1), vec(A.dot2)], order = [];
        ctx.tip.textContent = "صِلِ النقاط الثلاث على السبورة: اضغط كل نقطة.";
        var tg = pts.map(function (p, i) { var s = target(p, 0.42); s.userData.i = i; return s; });
        live = { hits: tg, onHit: function (s) {
          var i = s.userData.i; if (order.indexOf(i) >= 0) return;
          order.push(i); lit(s); ctx.sound.tick3(order.length - 1);
          if (order.length > 1) chalk(pts[order[order.length - 2]], pts[i], lines);
          if (order.length === 3) {
            while (lines.length) keep.push(lines.shift());       // the drawn triangle stays on the board
            setTimeout(function () { chalk(pts[order[2]], pts[order[0]], keep); ctx.sound.whoosh(); }, 340);
            done(k, ctx, "وصلتَ النقاط! ما اسم الشكل الذي رسمته؟ اضغط على البطاقة الصحيحة.");
          }
        } };
        return true;
      }
      if (k === 1 && A.pin0 && A.pin_kinds) {
        // the cards jump off the cork board and float in front of the pupil, big enough to tap; after the count they go back
        var n = 0, need = A.pin_kinds.filter(function (x) { return x !== "triangle"; }).length, last = A.pin_kinds.length - 1;
        var eye = new T.Vector3(0, EYE, 0), mid = eye.clone().add(vec(A.cork).sub(eye).normalize().multiplyScalar(2.6)); mid.y = EYE - 0.12;
        var dv = vec(A.cork).sub(eye); dv.y = 0; dv.normalize();
        var side = new T.Vector3(-dv.z, 0, dv.x);                       // across the view, in the order of the cards on the board
        if (side.dot(vec(A["pin" + last]).sub(vec(A.pin0))) < 0) side.negate();
        ctx.tip.textContent = "قفزت البطاقات من لوحة الفلين! اضغط كل مربع لتعُدّه.";
        var pins = A.pin_kinds.map(function (kind, i) {
          var from = vec(A["pin" + i]).add(new T.Vector3(0.05, 0, 0)), to = mid.clone().addScaledVector(side, (i - last / 2) * 0.62);
          var sp = sprite(shapeCv(kind, false), 0.001); sp.position.copy(from); sc.object3D.add(sp); temp.push(sp);
          sp.userData = { kind: kind, home: from, at: to, size: 0 };
          anim.push({ t0: performance.now() + 150 + i * 130, dur: 700, f: function (u) {
            sp.position.lerpVectors(from, to, u); sp.position.y += Math.sin(Math.PI * u) * 0.5;
            var q = 0.12 + 0.4 * u; sp.scale.set(q, q, 1); if (u >= 1) sp.userData.size = 0.52;
          } });
          return sp;
        });
        setTimeout(function () { ctx.sound.whoosh(); }, 200);
        live = { hits: pins, onHit: function (sp) {
          if (sp.userData.on || !sp.userData.size) return;
          if (sp.userData.kind === "triangle") {
            ctx.sound.thud(); pop(sp.userData.at, "✗", "#E2E8F0", "#B91C1C", ctx.head, 1300);
            var t0 = performance.now(), base = sp.userData.at.clone();
            anim.push({ t0: t0, dur: 420, f: function (u) { sp.position.copy(base).addScaledVector(side, Math.sin(u * Math.PI * 6) * 0.06 * (1 - u)); } });
            ctx.tip.textContent = "هذا مثلث، وليس مربعًا. عُدَّ المربعات فقط.";
            return;
          }
          n++; sp.userData.on = true; sp.material.map = texOf(shapeCv(sp.userData.kind, true)); ctx.sound.tick3(Math.min(2, n - 1));
          pop(sp.userData.at, ["١", "٢", "٣", "٤", "٥"][n - 1] || String(n), "#FFC21A", "#1B2A5E", ctx.head, 0);
          if (n < need) { ctx.tip.textContent = "أحسنت، تابع العدّ."; return; }
          solved[k] = 1; live = null;
          setTimeout(function () {             // back to the board
            ctx.sound.whoosh();
            pins.forEach(function (q, i) {
              var a0 = q.position.clone();
              anim.push({ t0: performance.now() + i * 90, dur: 600, f: function (u) { q.position.lerpVectors(a0, q.userData.home, u); var z = 0.52 * (1 - u) + 0.05; q.scale.set(z, z, 1); } });
            });
            temp.forEach(function (o) { if (pins.indexOf(o) < 0 && o.parent) o.parent.remove(o); });
          }, 1100);
          setTimeout(function () { clear(temp); ctx.tip.textContent = "عدَدْتَ المربعات! كم مربعًا على اللوحة؟ اضغط على البطاقة الصحيحة."; ctx.ready(); }, 1900);
        } };
        return true;
      }
      return false;
    };
    S.leave = function () { live = null; clear(temp); clear(lines); };
    var cv = sc.canvas, sx = 0, sy = 0;
    cv.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
    cv.addEventListener("pointerup", function (e) {
      if (!live || Math.hypot(e.clientX - sx, e.clientY - sy) > 14) return;
      var r = cv.getBoundingClientRect();
      RAY.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, sc.camera);
      var h = RAY.intersectObjects(live.hits, false);
      if (h.length) live.onHit(h[0].object);
    });
    (function loop(now) {
      anim = anim.filter(function (a) { var u = Math.min(1, (now - a.t0) / a.dur); a.f(u * u * (3 - 2 * u)); return u < 1; });
      temp.forEach(function (s) { if (s.userData.size && !s.userData.on) { var q = s.userData.size * (1 + (s.userData.kind ? 0.05 : 0.12) * Math.sin(now / 180)); s.scale.set(q, q, 1); } });
      requestAnimationFrame(loop);
    })(performance.now());
    S.test = { live: function () { return live; }, hit: function (i) { if (live && live.hits[i]) live.onHit(live.hits[i]); }, keep: keep };
    return api;
  };
})();
