(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var year = document.querySelector("#year");
  var form = document.querySelector("#lead-form");
  var status = document.querySelector("#form-status");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (year) year.textContent = String(new Date().getFullYear());

  if (!reduce) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.documentElement.classList.add("is-ready");
      });
    });
  } else {
    document.documentElement.classList.add("is-ready");
  }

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

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      form.classList.add("is-sent");
      var btn = form.querySelector(".submit");
      if (btn) btn.disabled = true;
      if (status) {
        status.hidden = false;
        status.textContent = "Thank you. We will be in touch.";
      }
    });
  }

  var reveal = document.querySelectorAll(".reveal");
  runRoutes(reduce);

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
  }, { threshold: 0.16, rootMargin: "0px 0px -5% 0px" });

  reveal.forEach(function (el) { observer.observe(el); });

  function runRoutes(reduced) {
    var keys = ["a", "b", "c", "d"];
    var drawStagger = [0, 0.14, 0.28, 0.42];
    var drawDuration = 1.25;
    var introHold = 0.4;
    var pulseDuration = 9;
    var pulseLen = 0.22;

    document.querySelectorAll(".field").forEach(function (svg) {
      var tracks = keys.map(function (key, index) {
        var draw = svg.querySelector(".route-draw.route-" + key);
        var pulse = svg.querySelector(".route-pulse.route-" + key);
        var hit = svg.querySelector(".hit-" + key);
        var head = svg.querySelector(".head-" + key);
        if (!draw || !pulse || !hit || !head) return null;
        draw.style.strokeDasharray = "1";
        draw.style.strokeDashoffset = reduced ? "0" : "1";
        pulse.style.strokeDasharray = "0.055 1";
        pulse.style.strokeDashoffset = "0.055";
        pulse.style.opacity = "0";
        head.style.opacity = "0";
        return {
          key: key,
          draw: draw,
          pulse: pulse,
          hit: hit,
          head: head,
          stagger: drawStagger[index],
          pulseSlot: index,
          len: draw.getTotalLength()
        };
      }).filter(Boolean);

      if (reduced) {
        tracks.forEach(function (t) {
          t.draw.style.strokeDashoffset = "0";
          t.draw.style.opacity = "0.85";
        });
        return;
      }

      var origin = performance.now();
      var introEnd = Math.max.apply(null, drawStagger) + drawDuration + introHold;

      function frame(now) {
        var elapsed = (now - origin) / 1000;

        tracks.forEach(function (track) {
          var local = (elapsed - track.stagger) / drawDuration;
          if (local <= 0) {
            track.draw.style.strokeDashoffset = "1";
            track.draw.style.opacity = "0.55";
          } else if (local >= 1) {
            track.draw.style.strokeDashoffset = "0";
            track.draw.style.opacity = "0.5";
          } else {
            track.draw.style.strokeDashoffset = String(1 - easeOutCubic(local));
            track.draw.style.opacity = "0.92";
          }

          // Arrival ring when initial draw completes
          paintHit(track, elapsed - (track.stagger + drawDuration), 0.5);

          if (elapsed < introEnd) {
            track.pulse.style.opacity = "0";
            track.head.style.opacity = "0";
            return;
          }

          var cycleT = ((elapsed - introEnd) % pulseDuration) / pulseDuration;
          var slotStart = track.pulseSlot * 0.2;
          var slotEnd = slotStart + pulseLen;
          if (cycleT < slotStart || cycleT > slotEnd) {
            track.pulse.style.opacity = "0";
            track.head.style.opacity = "0";
            return;
          }

          var p = (cycleT - slotStart) / (slotEnd - slotStart);
          var travel = easeInOut(p);
          var headLen = track.len * 0.28;
          track.pulse.style.strokeDasharray = headLen + " " + (track.len * 2);
          track.pulse.style.strokeDashoffset = String(headLen - travel * track.len);
          track.pulse.style.opacity = String(0.95 * fadeEnds(p, 0.06, 0.1));

          var pt = track.draw.getPointAtLength(travel * track.len);
          track.head.setAttribute("cx", pt.x);
          track.head.setAttribute("cy", pt.y);
          track.head.setAttribute("r", "6.5");
          track.head.style.opacity = String(0.95 * fadeEnds(p, 0.05, 0.08));

          // Destination pulse when traveling head arrives
          paintHit(track, p - 0.9, 0.42);
        });

        requestAnimationFrame(frame);
      }

      requestAnimationFrame(frame);
    });
  }

  function paintHit(track, t, span) {
    if (t < 0 || t > span) {
      track.hit.setAttribute("r", "0");
      track.hit.style.opacity = "0";
      return;
    }
    var u = t / span;
    var wave = Math.sin(u * Math.PI);
    track.hit.setAttribute("r", String(3 + wave * 8));
    track.hit.style.opacity = String(wave * 0.8);
  }

  function fadeEnds(p, inLen, outLen) {
    if (p < inLen) return easeOutCubic(p / inLen);
    if (p > 1 - outLen) return 1 - easeOutCubic((p - (1 - outLen)) / outLen);
    return 1;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
})();
