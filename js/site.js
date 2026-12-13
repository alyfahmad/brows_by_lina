(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";

  /* Small-screen menu */
  var header = $(".site-header");
  var toggle = $(".menu-toggle");
  function setMenu(open) {
    header.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", function () { setMenu(!header.classList.contains("is-open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener("click", function (e) {
    /* the dimmed page behind the menu belongs to the header element itself */
    if (e.target === header || !header.contains(e.target)) setMenu(false);
  });

  /* Content below the fold rises into place as it is reached */
  var reach = function (share) { return function (el) { return el.getBoundingClientRect().top < window.innerHeight * share; }; };
  var below = still ? [] : $$(".beside, .work, .full-phone, .compare-more, .quotes figure, .reviews h2, .reviews .actions, .people > div, .split > *, .photos img, .menu-head, .prices, .shot, .visit > *, .site-footer h2, .artist > *:not(img)")
    .filter(function (el) { return !reach(0.97)(el); });
  below.forEach(function (el) { el.classList.add("below"); });
  var arrive = function () {
    var now = below.filter(reach(0.94));
    if (!now.length) return;
    below = below.filter(function (el) { return now.indexOf(el) < 0; });
    now.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i * 90, 360) + "ms";
      el.classList.add("arriving");
      el.classList.remove("below");
      setTimeout(function () { el.classList.remove("arriving"); el.style.transitionDelay = ""; }, 1600);
    });
  };
  if (below.length) ["scroll", "resize", "load"].forEach(function (type) { window.addEventListener(type, arrive, { passive: true }); });

  /* Home: the photo and service name change together. The gold line over each
     service name is the clock, so hovering or focusing the list pauses it. */
  var hero = $(".hero");
  if (hero) {
    var photos = $$(".photo img", hero);
    var names = $$(".names > div", hero);
    var tabs = $$(".range a", hero);
    var current = 0;
    var wanted = 0;
    var load = function (n) {
      if (!photos[n].getAttribute("src")) photos[n].src = photos[n].getAttribute("data-src");
      return photos[n];
    };
    var show = function (n) {
      current = n;
      [photos, names, tabs].forEach(function (set) {
        set.forEach(function (el, i) { el.classList.toggle("on", i === n); });
      });
      load((n + 1) % photos.length);
    };
    var go = function (n) {
      n = (n + photos.length) % photos.length;
      wanted = n;
      if (n === current) return;
      var img = load(n);
      var ready = function () { if (wanted === n) show(n); };
      if (img.complete) ready(); else ["load", "error"].forEach(function (type) { img.addEventListener(type, ready, { once: true }); });
    };
    tabs.forEach(function (a, n) {
      a.addEventListener("animationend", function () { go(current + 1); });
      a.addEventListener("mouseenter", function () { go(n); });
      a.addEventListener("focus", function () { go(n); });
    });
    swipe($(".stage", hero), function (step) { go(current + step); });
    window.addEventListener("load", function () { load(1); });
  }

  function swipe(el, move) {
    var x0, y0;
    el.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
    });
  }

  /* Before and after: one slow sweep on arrival shows that the divider moves */
  $$(".compare").forEach(function (box) {
    var range = $("input", box);
    var touched = false;
    var paint = function () { box.style.setProperty("--x", range.value + "%"); };
    range.addEventListener("input", function () { touched = true; paint(); });
    range.addEventListener("pointerdown", function () { touched = true; });
    paint();
    if (still || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries, watcher) {
      if (!entries[0].isIntersecting) return;
      watcher.disconnect();
      var start = null;
      requestAnimationFrame(function sweep(now) {
        if (touched) return;
        if (start === null) start = now + 500;
        var t = Math.min(Math.max((now - start) / 2600, 0), 1);
        var smooth = t * t * (3 - 2 * t);
        range.value = 50 + 24 * Math.sin(smooth * Math.PI * 2) * (1 - smooth * 0.35);
        paint();
        if (t < 1) requestAnimationFrame(sweep);
      });
    }, { threshold: 0.6 }).observe(box);
  });

  /* Highlight today's row in the salon's own time zone */
  var today = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "America/New_York" }).format(new Date());
  $$('.hours [data-day~="' + today + '"]').forEach(function (row) { row.classList.add("today"); });

  /* Price list: mark the category being read */
  var rail = $(".rail");
  if (rail) {
    var links = $$("a", rail);
    var blocks = links.map(function (a) { return $(a.getAttribute("href")); });
    var active = -1;
    var mark = function () {
      var line = window.innerHeight * 0.35;
      var now = 0;
      blocks.forEach(function (b, n) { if (b.getBoundingClientRect().top <= line) now = n; });
      if (now === active) return;
      active = now;
      links.forEach(function (a, n) {
        if (n === now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      if (rail.scrollWidth > rail.clientWidth) {
        rail.scrollTo({ left: links[now].offsetLeft - (rail.clientWidth - links[now].offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
      }
    };
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
  }

  /* Gallery filter: photos that stay glide to their new place, the rest fade in */
  var shots = $$(".shot");
  var filters = $$(".filters button");
  filters.forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.dataset.filter;
      var before = shots.map(function (s) { return s.hidden ? null : s.getBoundingClientRect(); });
      filters.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      shots.forEach(function (s) {
        s.hidden = name !== "all" && s.dataset.type !== name;
      });
      /* further down the page, come back to the first photo */
      var grid = shots[0].parentElement;
      var edge = b.parentElement.getBoundingClientRect().bottom + 28;
      if (grid.getBoundingClientRect().top < edge - 60) window.scrollBy({ top: grid.getBoundingClientRect().top - edge, behavior: "instant" });
      arrive();
      if (still || !shots[0].animate) return;
      shots.forEach(function (s, i) {
        if (s.hidden) return;
        var now = s.getBoundingClientRect();
        if (now.top > window.innerHeight * 1.5) return;
        var near = before[i] && Math.abs(before[i].top - now.top) < window.innerHeight * 0.6;
        s.animate(near
          ? [{ transform: "translate(" + (before[i].left - now.left) + "px," + (before[i].top - now.top) + "px)" }, { transform: "none" }]
          : [{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }],
        { duration: 550, easing: ease });
      });
    });
  });

  /* Photo viewer (without <dialog> support the links simply open the photo) */
  var box = $(".lightbox");
  if (box && box.showModal) {
    var index = 0;
    var visible = [];
    var figure = $("figure", box);
    var big = $("img", box);
    var fill = function () {
      big.src = visible[index].href;
      big.alt = $("img", visible[index]).alt;
      $("figcaption", box).textContent = $("span", visible[index]).textContent;
      [1, -1].forEach(function (step) { new Image().src = visible[(index + step + visible.length) % visible.length].href; });
    };
    var turn = function (step) {
      index = (index + step + visible.length) % visible.length;
      if (still || !figure.animate) { fill(); return; }
      figure.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(" + step * -36 + "px)" }], { duration: 180, easing: "ease-in", fill: "forwards" }).onfinish = function () {
        fill();
        var enter = function () { figure.animate([{ opacity: 0, transform: "translateX(" + step * 36 + "px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: ease, fill: "forwards" }); };
        if (big.decode) big.decode().then(enter, enter); else enter();
      };
    };
    var shut = function () {
      if (still) { box.close(); return; }
      box.classList.add("leaving");
      setTimeout(function () { box.classList.remove("leaving"); box.close(); }, 260);
    };
    shots.forEach(function (s) {
      s.addEventListener("click", function (e) {
        e.preventDefault();
        visible = shots.filter(function (x) { return !x.hidden; });
        index = visible.indexOf(s);
        fill();
        box.showModal();
      });
    });
    $(".close", box).addEventListener("click", shut);
    $(".prev", box).addEventListener("click", function () { turn(-1); });
    $(".next", box).addEventListener("click", function () { turn(1); });
    box.addEventListener("click", function (e) { if (e.target === box) shut(); });
    box.addEventListener("cancel", function (e) { e.preventDefault(); shut(); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") turn(-1);
      if (e.key === "ArrowRight") turn(1);
    });
    swipe(box, turn);
  }

  /* Studio suite enquiry form (EmailJS) */
  var form = $("#contact-form");
  if (form) {
    var status = $(".form-status", form);
    var submit = $("[type=submit]", form);
    var label = submit.textContent;
    var done = function (message) {
      submit.disabled = false;
      submit.textContent = label;
      status.textContent = message;
    };
    /* If the mail service is down, the visitor's words go into an email instead */
    var fail = function (error) {
      if (error) console.error("EmailJS", error);
      var f = form.elements;
      var body = f.message.value + "\n\n" + [f.from_name.value, f.phone.value, f.email.value].filter(Boolean).join("\n");
      done("Sorry, that didn't send. ");
      var link = document.createElement("a");
      link.href = "mailto:browsandbeautybylina@gmail.com?subject=" + encodeURIComponent("Salon suite enquiry") + "&body=" + encodeURIComponent(body.trim());
      link.textContent = "Email your message";
      status.append(link, " or call (813) 270-6621.");
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!window.emailjs) { fail(); return; }
      submit.disabled = true;
      submit.textContent = "Sending…";
      status.textContent = "";
      window.emailjs.sendForm("service_u5kfwip", "template_3goia77", form, "7ls06xgsuFfcwvvbJ").then(function () {
        form.reset();
        done("Thank you. Your message has been sent.");
      }, fail);
    });
  }
})();
