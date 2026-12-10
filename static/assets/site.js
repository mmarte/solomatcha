// Click-to-load video: nothing is requested from YouTube until the reader clicks play.
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest(".video .play");
  if (!a) return;
  var box = a.closest(".video");
  var id = box && box.getAttribute("data-yt");
  if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
  e.preventDefault();
  var f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
  f.title = a.getAttribute("data-title") || "Video";
  f.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  a.replaceWith(f);
});

// Cookie consent: analytics scripts (listed in #consent-config) load only after the visitor accepts.
(function () {
  var KEY = "sm_consent";
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var cfg = document.getElementById("consent-config");
  var banner = document.getElementById("consent-banner");
  if (!cfg || !banner) return;
  var loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    var list = [];
    try { list = JSON.parse(cfg.textContent); } catch (e) {}
    list.forEach(function (item) {
      var s = document.createElement("script");
      if (item.src) { s.src = item.src; s.async = true; if (item.crossorigin) s.crossOrigin = item.crossorigin; } else { s.text = item.code; }
      document.head.appendChild(s);
    });
  }
  function clearCookies() {
    var host = location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (/^(_ga|_gid|_gat)/.test(name)) {
        ["", "; domain=" + host, "; domain=." + host].forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
        });
      }
    });
  }
  function show() { banner.hidden = false; }
  function hide() { banner.hidden = true; }
  function choose(v) {
    var before = read();
    write(v);
    hide();
    if (v === "granted") loadAnalytics();
    else { clearCookies(); if (before === "granted") location.reload(); }
  }
  var saved = read();
  if (saved === "granted") loadAnalytics();
  else if (saved !== "denied") show();
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-consent],[data-consent-open]");
    if (!t) return;
    if (t.hasAttribute("data-consent-open")) { show(); return; }
    choose(t.getAttribute("data-consent"));
  });
})();

// Price calculator (Tools page)
(function () {
  var price = document.getElementById("c-price");
  if (!price) return;
  var grams = document.getElementById("c-grams"), cup = document.getElementById("c-cup");
  function fmt(n) { return isFinite(n) && n > 0 ? n.toLocaleString(undefined, { maximumFractionDigits: n < 1 ? 3 : 2 }) : "–"; }
  function calc() {
    var p = parseFloat(price.value), g = parseFloat(grams.value), c = parseFloat(cup.value);
    var ppg = p / g;
    document.getElementById("c-ppg").textContent = fmt(ppg);
    document.getElementById("c-ppc").textContent = fmt(ppg * c);
    document.getElementById("c-cups").textContent = fmt(Math.floor(g / c));
  }
  [price, grams, cup].forEach(function (el) { el.addEventListener("input", calc); });
  calc();
})();

// Site search: filters /search.json in the browser; nothing is sent anywhere.
(function () {
  var box = document.getElementById("results");
  var input = document.getElementById("q");
  if (!box || !input) return;
  var data = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render() {
    var q = input.value.trim().toLowerCase();
    if (!data || !q) { box.innerHTML = q ? "" : '<li class="empty">Type to search guides, products and tools.</li>'; return; }
    var words = q.split(/\s+/);
    var hits = data.map(function (r) {
      var hay = (r.t + " " + r.d).toLowerCase(), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (hay.indexOf(words[i]) === -1) return null;
        score += r.t.toLowerCase().indexOf(words[i]) !== -1 ? 2 : 1;
      }
      return { r: r, s: score };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
    box.innerHTML = hits.length ? hits.map(function (h) {
      return '<li><span class="t"><a href="' + esc(h.r.u) + '">' + esc(h.r.t) + '</a></span><span class="k">' + esc(h.r.k) + '</span><p class="d">' + esc(h.r.d) + '</p></li>';
    }).join("") : '<li class="empty">No results. Try a shorter word.</li>';
  }
  var qs = new URLSearchParams(location.search).get("q");
  if (qs) input.value = qs;
  input.addEventListener("input", render);
  fetch("/search.json").then(function (r) { return r.json(); }).then(function (d) { data = d; render(); }).catch(function () {
    box.innerHTML = '<li class="empty">Search could not load. Browse the <a href="/guides/">archive</a> instead.</li>';
  });
})();

// Home page: pick a different matcha video each visit, and "Surprise me" for guides.
(function () {
  var box = document.getElementById("watch-box");
  if (!box) return;
  var videos;
  try { videos = JSON.parse(box.getAttribute("data-videos")); } catch (e) { return; }
  if (!videos || !videos.length) return;
  var next = document.getElementById("video-next");
  var current = videos[0].id;
  function remember(id) { try { localStorage.setItem("sm_lastvideo", id); } catch (e) {} }
  function last() { try { return localStorage.getItem("sm_lastvideo"); } catch (e) { return null; } }
  function set(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
  function show(v) {
    current = v.id;
    var fig = box.querySelector(".video");
    fig.setAttribute("data-yt", v.id);
    var frame = fig.querySelector(".frame");
    frame.textContent = "";
    var a = document.createElement("a");
    a.className = "play"; a.href = "https://www.youtube.com/watch?v=" + v.id; a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("data-title", v.title);
    var img = document.createElement("img");
    img.alt = ""; img.width = 480; img.height = 360; img.referrerPolicy = "no-referrer";
    img.src = "https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg";
    img.onerror = function () { // thumbnail missing: the video is gone, so drop it and try another
      if (videos.length < 2) return; // keep the last one rather than leave an empty section
      videos = videos.filter(function (x) { return x.id !== v.id; });
      show(videos[Math.floor(Math.random() * videos.length)]);
      if (next) next.hidden = videos.length < 2;
    };
    var badge = document.createElement("span"); badge.className = "badge"; badge.setAttribute("aria-hidden", "true");
    var label = document.createElement("span"); label.className = "label"; label.textContent = "Play video: " + v.title;
    a.appendChild(img); a.appendChild(badge); a.appendChild(label); frame.appendChild(a);
    set("v-topic", v.topic); set("v-title", v.title); set("v-credit", v.credit + " Not produced by SoloMatcha.");
    var g = document.getElementById("v-guide"); if (g) { g.href = v.guide_url; g.textContent = v.guide_label; g.hidden = !v.guide_url; }
    var y = document.getElementById("v-yt"); if (y) y.href = "https://www.youtube.com/watch?v=" + v.id;
    remember(v.id);
  }
  function pick() {
    var pool = videos.filter(function (v) { return v.id !== current && v.id !== last(); });
    if (!pool.length) pool = videos.filter(function (v) { return v.id !== current; });
    if (!pool.length) pool = videos;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (videos.length > 1) {
    show(pick());
    if (next) { next.hidden = false; next.addEventListener("click", function () { show(pick()); }); }
  } else { remember(videos[0].id); }

  var s = document.getElementById("surprise");
  if (s) s.addEventListener("click", function (e) {
    e.preventDefault();
    fetch("/search.json").then(function (r) { return r.json(); }).then(function (rows) {
      var g = rows.filter(function (r) { return r.k === "Guide"; });
      if (g.length) location.href = g[Math.floor(Math.random() * g.length)].u;
    }).catch(function () { location.href = "/guides/"; });
  });
})();

// Home page motion: rotating top bar, currency tabs, count-up numbers, scroll reveal.
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var bar = document.getElementById("topbar");
  if (bar && !reduce) {
    var msgs; try { msgs = JSON.parse(bar.getAttribute("data-msgs")); } catch (e) { msgs = null; }
    if (msgs && msgs.length > 1) {
      var i = 0, span = bar.querySelector("span");
      setInterval(function () {
        span.classList.add("fade");
        setTimeout(function () { i = (i + 1) % msgs.length; span.textContent = msgs[i]; span.classList.remove("fade"); }, 350);
      }, 5000);
    }
  }

  var tabs = document.querySelectorAll(".tabs button");
  if (tabs.length) {
    var cards = document.querySelectorAll(".pcard");
    var apply = function (cur) {
      cards.forEach(function (c) { c.hidden = c.getAttribute("data-cur") !== cur; });
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-cur") === cur ? "true" : "false"); });
    };
    tabs.forEach(function (t) { t.addEventListener("click", function () { apply(t.getAttribute("data-cur")); }); });
    apply(tabs[0].getAttribute("data-cur"));
  }

  if (reduce || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js-reveal");
  var targets = document.querySelectorAll(".section, .band, .widget, .gcards li, .pcard");
  targets.forEach(function (el) { el.classList.add("reveal"); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
      var n = en.target.querySelector && en.target.querySelector("strong[data-count]");
      if (en.target.matches && en.target.matches(".widget")) n = en.target.querySelector("strong[data-count]");
      if (n) {
        var end = parseInt(n.getAttribute("data-count"), 10), t0 = null;
        var step = function (t) { if (t0 === null) t0 = t; var p = Math.min((t - t0) / 900, 1); n.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
        n.textContent = "0"; requestAnimationFrame(step);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  targets.forEach(function (el) { io.observe(el); });
  // never leave content hidden if something goes wrong
  setTimeout(function () { targets.forEach(function (el) { el.classList.add("in"); }); }, 6000);
})();
