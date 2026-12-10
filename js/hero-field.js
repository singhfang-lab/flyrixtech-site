/* Continuous layered field inspired by Moloco's hero motion language.
   Our own route idea: arcs that keep relating to overseas market destinations. */
(function () {
  var canvas = document.getElementById("hero-canvas");
  if (!canvas) return;

  var params = new URLSearchParams(location.search);
  var still = params.get("still");
  var reduce =
    still === "1" ||
    still === "mid" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ctx = canvas.getContext("2d", { alpha: true });
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;
  var dests = [];
  var running = false;
  var t0 = 0;
  var LOOP = 14000;

  // Closed elliptical pencil arcs (Moloco-like orbits)
  var orbits = [
    { cx: 0.38, cy: 0.50, rx: 0.52, ry: 0.38, rot0: -0.55, spin: 0.018, phase: 0.0, dash: null, w: 1.05, a: 0.34, win: 0.72 },
    { cx: 0.42, cy: 0.48, rx: 0.46, ry: 0.30, rot0: 0.35, spin: -0.022, phase: 1.1, dash: [1.5, 3.8], w: 0.85, a: 0.26, win: 1 },
    { cx: 0.34, cy: 0.55, rx: 0.58, ry: 0.26, rot0: 0.12, spin: 0.014, phase: 2.0, dash: null, w: 0.95, a: 0.28, win: 0.55 },
    { cx: 0.48, cy: 0.46, rx: 0.40, ry: 0.42, rot0: -0.9, spin: -0.016, phase: 0.4, dash: [1, 3.2], w: 0.75, a: 0.22, win: 1 },
    { cx: 0.30, cy: 0.52, rx: 0.68, ry: 0.34, rot0: 0.2, spin: 0.01, phase: 3.2, dash: null, w: 0.8, a: 0.2, win: 0.62 },
    { cx: 0.44, cy: 0.58, rx: 0.36, ry: 0.28, rot0: 0.7, spin: 0.028, phase: 1.7, dash: [0.8, 2.6], w: 0.7, a: 0.24, win: 1 },
    { cx: 0.36, cy: 0.44, rx: 0.50, ry: 0.46, rot0: -0.25, spin: -0.012, phase: 4.1, dash: null, w: 0.9, a: 0.25, win: 0.48 },
    { cx: 0.50, cy: 0.52, rx: 0.55, ry: 0.22, rot0: 0.05, spin: 0.02, phase: 2.6, dash: [2, 5], w: 0.65, a: 0.18, win: 1 },
    { cx: 0.28, cy: 0.60, rx: 0.44, ry: 0.36, rot0: 0.85, spin: -0.019, phase: 0.9, dash: null, w: 0.85, a: 0.22, win: 0.66 },
    { cx: 0.40, cy: 0.50, rx: 0.72, ry: 0.40, rot0: -0.4, spin: 0.008, phase: 5.0, dash: [1.2, 4.5], w: 0.6, a: 0.16, win: 1 },
    { cx: 0.46, cy: 0.40, rx: 0.32, ry: 0.50, rot0: 1.1, spin: 0.024, phase: 3.6, dash: null, w: 0.75, a: 0.2, win: 0.58 },
    { cx: 0.33, cy: 0.48, rx: 0.60, ry: 0.20, rot0: -0.15, spin: -0.015, phase: 1.4, dash: [0.6, 2.4], w: 0.7, a: 0.2, win: 1 }
  ];

  function wash(t) {
    // Continuous morph: large soft blob ↔ smaller lens/teardrop, can fade and return
    var a = t * Math.PI * 2;
    var breath = 0.5 + 0.5 * Math.sin(a);
    var morph = 0.5 + 0.5 * Math.sin(a * 0.85 - 0.6);
    var fade = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(a * 0.7 + 1.4));
    return {
      cx: 0.40 + 0.07 * Math.sin(a * 0.55),
      cy: 0.48 + 0.05 * Math.cos(a * 0.45),
      rx: 0.16 + 0.14 * breath * (0.65 + 0.35 * morph),
      ry: 0.12 + 0.10 * (1 - breath * 0.5) * (0.7 + 0.3 * (1 - morph)),
      tip: 0.45 * morph,
      rot: -0.3 + 0.55 * Math.sin(a * 0.6),
      alpha: fade
    };
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(1, Math.floor(rect.width));
    H = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layoutDests();
  }

  function layoutDests() {
    dests = [];
    var rail = document.querySelector(".dest-rail");
    if (!rail) return;
    var cr = canvas.getBoundingClientRect();
    rail.querySelectorAll(".dest").forEach(function (el) {
      var r = el.getBoundingClientRect();
      dests.push({
        x: r.left - cr.left,
        y: r.top + r.height * 0.5 - cr.top
      });
    });
  }

  function drawWash(t01) {
    var s = wash(t01);
    var cx = s.cx * W, cy = s.cy * H;
    var rx = s.rx * Math.max(W, H), ry = s.ry * Math.max(W, H);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(s.rot);

    var g = ctx.createLinearGradient(-rx, 0, rx, 0);
    var a = s.alpha;
    g.addColorStop(0, "rgba(240, 225, 110, " + (0.55 * a) + ")");
    g.addColorStop(0.4, "rgba(150, 215, 110, " + (0.48 * a) + ")");
    g.addColorStop(0.75, "rgba(100, 205, 185, " + (0.38 * a) + ")");
    g.addColorStop(1, "rgba(120, 200, 215, " + (0.12 * a) + ")");

    ctx.beginPath();
    var tip = s.tip;
    for (var i = 0; i <= 72; i++) {
      var ang = (i / 72) * Math.PI * 2;
      // teardrop / lens morph
      var tear = 1 + tip * Math.pow(Math.max(0, Math.cos(ang)), 2.2);
      var lens = 1 - tip * 0.4 * Math.abs(Math.sin(ang));
      var x = Math.cos(ang) * rx * tear * lens;
      var y = Math.sin(ang) * ry * (1 + tip * 0.2 * Math.sin(ang));
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.filter = "blur(" + Math.max(10, Math.min(W, H) * 0.035) + "px)";
    ctx.fillStyle = g;
    ctx.fill();
    ctx.filter = "none";
    ctx.restore();
  }

  function drawOrbit(o, tSec, t01) {
    var cx = o.cx * W + Math.sin(tSec * o.spin * 6 + o.phase) * 6;
    var cy = o.cy * H + Math.cos(tSec * o.spin * 5 + o.phase) * 5;
    var breathe = 1 + 0.05 * Math.sin(tSec * 0.7 + o.phase);
    var rx = o.rx * W * breathe;
    var ry = o.ry * H * (2 - breathe);
    var rot = o.rot0 + tSec * o.spin * Math.PI * 2;

    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(8, rx), Math.max(8, ry), rot, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(18, 17, 15, " + o.a + ")";
    ctx.lineWidth = o.w;
    ctx.lineCap = "round";

    if (o.dash) {
      ctx.setLineDash(o.dash);
      ctx.lineDashOffset = -tSec * 14 * (o.spin >= 0 ? 1 : -1) - o.phase * 8;
    } else {
      // Sliding window so arcs appear to redraw rather than sit as full rings
      var circ = Math.PI * (1.5 * (rx + ry));
      var win = circ * (o.win * (0.85 + 0.15 * Math.sin(tSec + o.phase)));
      ctx.setLineDash([win, circ]);
      ctx.lineDashOffset = -tSec * 55 * Math.abs(o.spin) * 18 - o.phase * 40;
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawRoutes(t01, tSec) {
    // Thin destination-bound curves that keep swaying — our route idea
    for (var i = 0; i < dests.length; i++) {
      var d = dests[i];
      var ox = -0.04 * W;
      var oy = 0.50 * H + Math.sin(tSec * 0.55 + i * 0.9) * 10;
      var c1x = W * (0.22 + 0.05 * Math.sin(tSec * 0.4 + i));
      var c1y = oy + (d.y - oy) * 0.2 + Math.sin(tSec * 0.7 + i * 1.3) * 18;
      var c2x = W * (0.55 + 0.04 * Math.cos(tSec * 0.35 + i));
      var c2y = d.y + Math.sin(tSec * 0.5 + i * 0.6) * 12;

      // faint continuous path
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, d.x - 12, d.y);
      ctx.strokeStyle = "rgba(18, 17, 15, 0.14)";
      ctx.lineWidth = 0.8;
      ctx.setLineDash([]);
      ctx.stroke();

      // traveling pencil segment
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, d.x - 12, d.y);
      ctx.strokeStyle = "rgba(18, 17, 15, 0.38)";
      ctx.lineWidth = 1.05;
      ctx.setLineDash([W * 0.18, W * 0.7]);
      ctx.lineDashOffset = -(tSec * 55 + i * 40);
      ctx.stroke();
      ctx.setLineDash([]);

      // node near destination
      var pulse = 0.5 + 0.5 * Math.sin(tSec * 1.4 + i);
      ctx.beginPath();
      ctx.arc(d.x - 12, d.y, 1.5 + 0.7 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(18, 17, 15, " + (0.4 + 0.25 * pulse) + ")";
      ctx.fill();
    }
  }

  function drawField(elapsed) {
    var t01 = ((elapsed % LOOP) + LOOP) % LOOP / LOOP;
    var tSec = elapsed / 1000;
    ctx.clearRect(0, 0, W, H);
    drawWash(t01);
    var i;
    for (i = 0; i < orbits.length; i++) drawOrbit(orbits[i], tSec, t01);
    drawRoutes(t01, tSec);
  }

  function frame(now) {
    if (!running) return;
    drawField(now - t0);
    requestAnimationFrame(frame);
  }

  function paintStill(kind) {
    drawField(kind === "mid" ? 3800 : 8200);
  }

  function startLoop() {
    if (reduce) {
      paintStill(still === "mid" ? "mid" : "settled");
      return;
    }
    running = true;
    t0 = performance.now();
    requestAnimationFrame(frame);
  }

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(function () {
      resize();
      if (reduce) paintStill(still === "mid" ? "mid" : "settled");
    }).observe(canvas.parentElement || canvas);
  } else {
    window.addEventListener("resize", function () {
      resize();
      if (reduce) paintStill(still === "mid" ? "mid" : "settled");
    });
  }

  requestAnimationFrame(function () {
    resize();
    startLoop();
  });
})();
