(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var year = document.querySelector("#year");

  if (year) year.textContent = String(new Date().getFullYear());

  function onScroll() {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function closeNav(restoreFocus) {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Menu";
    document.body.classList.remove("nav-open");
    if (restoreFocus) toggle.focus();
  }

  function openNav() {
    nav.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.textContent = "Close";
    document.body.classList.add("nav-open");
    var first = nav.querySelector("a");
    if (first) first.focus();
  }

  toggle.addEventListener("click", function () {
    if (nav.classList.contains("is-open")) closeNav(false);
    else openNav();
  });

  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (window.innerWidth <= 960) closeNav(false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) closeNav(true);
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 960 && nav.classList.contains("is-open")) closeNav(false);
  });

  var reveal = document.querySelectorAll(".reveal");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  runDepartures(reduce);

  if (reduce || !("IntersectionObserver" in window)) {
    reveal.forEach(function (el) { el.classList.add("is-in"); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });

  reveal.forEach(function (el) { observer.observe(el); });

  function runDepartures(reduced) {
    var legs = [
      { route: ".route-a", a: 0.0, b: 0.24 },
      { route: ".route-b", a: 0.25, b: 0.49 },
      { route: ".route-c", a: 0.5, b: 0.74 },
      { route: ".route-d", a: 0.75, b: 0.995 }
    ];
    var duration = 24000;
    var ns = "http://www.w3.org/2000/svg";

    document.querySelectorAll(".field").forEach(function (svg) {
      var suffix = svg.classList.contains("field-mobile") ? "m" : "d";
      var mobile = suffix === "m";
      if (!svg.querySelector("#beam-blur-" + suffix)) {
        var defs = document.createElementNS(ns, "defs");
        var beamBlur = document.createElementNS(ns, "filter");
        beamBlur.setAttribute("id", "beam-blur-" + suffix);
        beamBlur.setAttribute("x", "-50%");
        beamBlur.setAttribute("y", "-50%");
        beamBlur.setAttribute("width", "200%");
        beamBlur.setAttribute("height", "200%");
        beamBlur.innerHTML = '<feGaussianBlur stdDeviation="' + (mobile ? "1.35" : "2.1") + '"/>';
        var bloomBlur = document.createElementNS(ns, "filter");
        bloomBlur.setAttribute("id", "bloom-blur-" + suffix);
        bloomBlur.setAttribute("x", "-120%");
        bloomBlur.setAttribute("y", "-120%");
        bloomBlur.setAttribute("width", "340%");
        bloomBlur.setAttribute("height", "340%");
        bloomBlur.innerHTML = '<feGaussianBlur stdDeviation="' + (mobile ? "4" : "6") + '"/>';
        defs.appendChild(beamBlur);
        defs.appendChild(bloomBlur);
        svg.insertBefore(defs, svg.firstChild);
      }

      var tracks = legs.map(function (leg, index) {
        var path = svg.querySelector(leg.route);
        if (!path) return null;
        var grad = document.createElementNS(ns, "linearGradient");
        grad.setAttribute("id", "wash-" + suffix + "-" + index);
        grad.setAttribute("gradientUnits", "userSpaceOnUse");
        grad.innerHTML = [
          '<stop offset="0%" stop-color="#d5e28a" stop-opacity="0"/>',
          '<stop offset="18%" stop-color="#d2e28a" stop-opacity="0.16"/>',
          '<stop offset="40%" stop-color="#c6de8c" stop-opacity="0.42"/>',
          '<stop offset="58%" stop-color="#b7dba0" stop-opacity="0.7"/>',
          '<stop offset="74%" stop-color="#a4d7ae" stop-opacity="0.5"/>',
          '<stop offset="88%" stop-color="#8fd0bc" stop-opacity="0.28"/>',
          '<stop offset="100%" stop-color="#7ecfc4" stop-opacity="0.06"/>'
        ].join("");
        svg.querySelector("defs").appendChild(grad);
        var ribbon = document.createElementNS(ns, "path");
        ribbon.setAttribute("class", "ribbon");
        ribbon.setAttribute("fill", "url(#wash-" + suffix + "-" + index + ")");
        ribbon.setAttribute("filter", "url(#beam-blur-" + suffix + ")");
        var bloom = document.createElementNS(ns, "circle");
        bloom.setAttribute("class", "bloom");
        bloom.setAttribute("r", "3");
        bloom.setAttribute("filter", "url(#bloom-blur-" + suffix + ")");
        var places = svg.querySelector(".places");
        places.parentNode.insertBefore(ribbon, places);
        places.parentNode.insertBefore(bloom, places);
        return {
          path: path,
          ribbon: ribbon,
          grad: grad,
          bloom: bloom,
          a: leg.a,
          b: leg.b,
          half: mobile ? 8.5 : 13
        };
      }).filter(Boolean);

      if (reduced) return;

      var origin = performance.now();
      function place(now) {
        var t = ((now - origin) % duration) / duration;
        tracks.forEach(function (track) { paintLeg(track, t); });
        requestAnimationFrame(place);
      }
      requestAnimationFrame(place);
    });
  }

  function paintLeg(track, t) {
    if (t < track.a || t > track.b) {
      track.ribbon.style.opacity = "0";
      track.bloom.style.opacity = "0";
      return;
    }
    var p = (t - track.a) / (track.b - track.a);
    var fade = 1;
    if (p < 0.08) fade = smoothstep(p / 0.08);
    else if (p > 0.9) fade = 1 - smoothstep((p - 0.9) / 0.1);
    var travel = smoothstep(clamp((p - 0.03) / 0.66, 0, 1));
    var shrink = p > 0.7 ? clamp(1 - (p - 0.7) / 0.18, 0, 1) : 1;
    var trail = Math.min(0.3, travel) * shrink;
    var length = track.path.getTotalLength();
    var end = track.path.getPointAtLength(length);
    if (trail > 0.012) {
      var headU = travel;
      var tailU = Math.max(0, headU - trail);
      track.ribbon.setAttribute("d", ribbonPath(track.path, tailU, headU, track.half));
      var tail = track.path.getPointAtLength(tailU * length);
      var tip = track.path.getPointAtLength(headU * length);
      track.grad.setAttribute("x1", tail.x);
      track.grad.setAttribute("y1", tail.y);
      track.grad.setAttribute("x2", tip.x);
      track.grad.setAttribute("y2", tip.y);
      track.ribbon.style.opacity = String(fade);
    } else {
      track.ribbon.style.opacity = "0";
    }
    var bloom = 0;
    if (p > 0.66 && p < 0.98) bloom = Math.sin(clamp((p - 0.66) / 0.32, 0, 1) * Math.PI);
    track.bloom.setAttribute("cx", end.x);
    track.bloom.setAttribute("cy", end.y);
    track.bloom.setAttribute("r", String(2.6 + bloom * (track.half > 10 ? 20 : 13)));
    track.bloom.style.opacity = String(bloom * fade * 0.62);
  }

  function ribbonPath(path, u0, u1, maxHalf) {
    var len = path.getTotalLength();
    var n = 32;
    var nose = maxHalf * 0.2;
    var left = [];
    var right = [];
    var tipPoint = null;
    var tangent = null;
    var normal = null;
    for (var i = 0; i <= n; i++) {
      var s = i / n;
      var u = u0 + (u1 - u0) * s;
      var frame = pathFrame(path, len, u);
      if (i === n) {
        tipPoint = frame.pt;
        tangent = frame.tangent;
        normal = frame.normal;
      }
      var rise = smoothstep(Math.min(1, s / 0.34));
      var taper = smoothstep(clamp((s - 0.42) / 0.58, 0, 1));
      var w = maxHalf * rise * (1 - taper) + nose * taper;
      left.push(offset(frame, w));
      right.push(offset(frame, -w));
    }
    var cap = [];
    for (var k = 1; k < 10; k++) {
      var ang = Math.PI * k / 10;
      cap.push(
        (tipPoint.x + Math.cos(ang) * nose * normal.x + Math.sin(ang) * nose * tangent.x).toFixed(2) + "," +
        (tipPoint.y + Math.cos(ang) * nose * normal.y + Math.sin(ang) * nose * tangent.y).toFixed(2)
      );
    }
    var d = "M" + left[0];
    for (var a = 1; a < left.length; a++) d += "L" + left[a];
    for (var c = 0; c < cap.length; c++) d += "L" + cap[c];
    for (var b = right.length - 1; b >= 0; b--) d += "L" + right[b];
    return d + "Z";
  }

  function pathFrame(path, len, u) {
    var pt = path.getPointAtLength(clamp(u, 0, 1) * len);
    var before = path.getPointAtLength(clamp(u - 0.008, 0, 1) * len);
    var after = path.getPointAtLength(clamp(u + 0.008, 0, 1) * len);
    var tx = after.x - before.x;
    var ty = after.y - before.y;
    var mag = Math.hypot(tx, ty) || 1;
    return {
      pt: pt,
      tangent: { x: tx / mag, y: ty / mag },
      normal: { x: -ty / mag, y: tx / mag }
    };
  }

  function offset(frame, w) {
    return (frame.pt.x + frame.normal.x * w).toFixed(2) + "," + (frame.pt.y + frame.normal.y * w).toFixed(2);
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
})();
