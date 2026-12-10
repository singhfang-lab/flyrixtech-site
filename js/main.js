(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var year = document.querySelector("#year");
  var form = document.querySelector("#lead-form");
  var status = document.querySelector("#form-status");
  var stillParam = new URLSearchParams(location.search).get("still");
  var still = stillParam === "1" || stillParam === "mid";
  var reduce = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
  reveal.forEach(function (el) { observer.observe(el); });
})();
