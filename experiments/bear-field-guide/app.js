(function () {
  "use strict";

  var BEARS = window.BEARS || [];
  var SIZE_MAX = 600;

  // Shared palette: outline ink and a warm cream for muzzles and bellies.
  var INK = "#1f2a24";
  var CREAM = "#f6ecd6";

  // Each bear is drawn from one template with per-species colours and marks.
  var LOOKS = {
    "polar":          { body: "#f2f5f3", head: "#f2f5f3", muzzle: "#ffffff", ear: "#e3e9e6", nose: INK },
    "brown":          { body: "#8b5a3c", head: "#94633f", muzzle: "#c9986d", ear: "#6d4429", nose: INK, hump: true },
    "american-black": { body: "#2e3330", head: "#2e3330", muzzle: "#6f5f52", ear: "#1f2321", nose: INK },
    "asian-black":    { body: "#2e3330", head: "#2e3330", muzzle: "#3d4440", ear: "#1f2321", nose: INK, chest: "crescent", chin: true },
    "giant-panda":    { body: "#fbfaf6", head: "#fbfaf6", muzzle: "#fbfaf6", ear: INK, nose: INK, patches: true, arms: INK },
    "sun":            { body: "#3a2c24", head: "#3a2c24", muzzle: "#cf9f74", ear: "#2a1f19", nose: INK, chest: "sun" },
    "sloth":          { body: "#5b4636", head: "#5b4636", muzzle: "#e2c9a2", ear: "#3f3024", nose: INK, snout: true, mane: true },
    "spectacled":     { body: "#3b3029", head: "#3b3029", muzzle: "#d9bf93", ear: "#2a221d", nose: INK, glasses: true }
  };

  function bearSVG(id, awake) {
    var k = LOOKS[id] || LOOKS.brown;
    var s = 'stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"';
    var parts = [];

    // Legs and body
    parts.push('<ellipse cx="60" cy="84" rx="32" ry="27" fill="' + k.body + '" ' + s + '/>');
    if (k.hump) parts.push('<path d="M36 64 Q60 36 84 64 Z" fill="' + k.body + '" ' + s + '/>');
    parts.push('<ellipse cx="42" cy="105" rx="10" ry="6.5" fill="' + (k.arms || k.body) + '" ' + s + '/>');
    parts.push('<ellipse cx="78" cy="105" rx="10" ry="6.5" fill="' + (k.arms || k.body) + '" ' + s + '/>');
    if (k.patches) {
      parts.push('<ellipse cx="36" cy="80" rx="8" ry="13" transform="rotate(20 36 80)" fill="' + INK + '"/>');
      parts.push('<ellipse cx="84" cy="80" rx="8" ry="13" transform="rotate(-20 84 80)" fill="' + INK + '"/>');
    }
    if (k.chest === "crescent") {
      parts.push('<path d="M50 74 Q60 88 70 74 Q60 82 50 74 Z" fill="' + CREAM + '" stroke="' + CREAM + '" stroke-width="5" stroke-linejoin="round"/>');
    }
    if (k.chest === "sun") {
      parts.push('<path d="M48 72 Q60 92 72 72" fill="none" stroke="#e6a25a" stroke-width="6" stroke-linecap="round"/>');
    }

    // Waving arm (behind body, rotates when awake)
    var armClass = awake ? ' class="arm-wave"' : '';
    parts.push('<g' + armClass + '><ellipse cx="88" cy="80" rx="8" ry="15" transform="rotate(-25 88 80)" fill="' + (k.arms || k.body) + '" ' + s + '/></g>');

    // Ears
    parts.push('<circle cx="37" cy="30" r="9" fill="' + k.ear + '" ' + s + '/>');
    parts.push('<circle cx="83" cy="30" r="9" fill="' + k.ear + '" ' + s + '/>');
    if (k.patches) {
      parts.push('<circle cx="37" cy="30" r="9" fill="' + INK + '"/>');
      parts.push('<circle cx="83" cy="30" r="9" fill="' + INK + '"/>');
    }

    // Head
    if (k.mane) {
      parts.push('<circle cx="60" cy="50" r="27" fill="' + k.head + '" ' + s + '/>');
    } else {
      parts.push('<circle cx="60" cy="48" r="25" fill="' + k.head + '" ' + s + '/>');
    }

    // Face marks
    if (k.patches) {
      parts.push('<ellipse cx="46" cy="46" rx="8" ry="7" transform="rotate(-25 46 46)" fill="' + INK + '"/>');
      parts.push('<ellipse cx="74" cy="46" rx="8" ry="7" transform="rotate(25 74 46)" fill="' + INK + '"/>');
    }
    if (k.glasses) {
      parts.push('<path d="M40 44 Q46 36 52 44" fill="none" stroke="' + CREAM + '" stroke-width="3.4" stroke-linecap="round"/>');
      parts.push('<path d="M68 44 Q74 36 80 44" fill="none" stroke="' + CREAM + '" stroke-width="3.4" stroke-linecap="round"/>');
      parts.push('<path d="M52 50 Q60 46 68 50" fill="none" stroke="' + CREAM + '" stroke-width="2" stroke-linecap="round" opacity=".7"/>');
    }

    // Muzzle
    if (k.snout) {
      parts.push('<ellipse cx="60" cy="62" rx="17" ry="13" fill="' + k.muzzle + '" ' + s + '/>');
    } else {
      parts.push('<ellipse cx="60" cy="59" rx="13" ry="10" fill="' + k.muzzle + '" ' + s + '/>');
    }
    if (k.chin) {
      parts.push('<path d="M52 66 Q60 72 68 66" fill="none" stroke="' + CREAM + '" stroke-width="4" stroke-linecap="round"/>');
    }

    // Nose and mouth
    parts.push('<ellipse cx="60" cy="55" rx="5" ry="3.6" fill="' + k.nose + '"/>');
    parts.push('<path d="M60 58.5 V63" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>');
    parts.push('<path d="M55 63.5 Q60 68 65 63.5" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>');

    // Eyes (open when awake, happy arcs when asleep)
    if (awake) {
      parts.push('<circle cx="50" cy="44" r="3.4" fill="' + INK + '"/>');
      parts.push('<circle cx="70" cy="44" r="3.4" fill="' + INK + '"/>');
      parts.push('<circle cx="51" cy="43" r="1" fill="#fff"/>');
      parts.push('<circle cx="71" cy="43" r="1" fill="#fff"/>');
    } else {
      parts.push('<path d="M46 45 Q50 41 54 45" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>');
      parts.push('<path d="M66 45 Q70 41 74 45" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>');
    }
    // Blush
    parts.push('<circle cx="40" cy="54" r="3.4" fill="#f0a08a" opacity=".55"/>');
    parts.push('<circle cx="80" cy="54" r="3.4" fill="#f0a08a" opacity=".55"/>');

    return '<svg class="bear-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' + parts.join("") + '</svg>';
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function statusBadge(status) {
    var vu = status === "Vulnerable";
    return el("span", "badge " + (vu ? "badge-vu" : "badge-lc"), status);
  }

  // Hero row: small static bears that jump to their card on tap.
  function renderHero() {
    var row = document.getElementById("heroRow");
    BEARS.forEach(function (b) {
      var li = el("li");
      var a = el("a", "hero-bear");
      a.href = "#bear-" + b.id;
      a.setAttribute("aria-label", b.common);
      a.innerHTML = bearSVG(b.id, false);
      a.appendChild(el("span", "hero-name", b.common.replace(" bear", "")));
      li.appendChild(a);
      row.appendChild(li);
    });
  }

  function renderSize() {
    var list = document.getElementById("sizeChart");
    BEARS.slice().sort(function (a, b) { return b.sizeKg - a.sizeKg; }).forEach(function (b) {
      var li = el("li", "size-row");
      var head = el("div", "size-head");
      head.appendChild(el("span", "size-name", b.common));
      head.appendChild(el("span", "size-val", b.size));
      var track = el("div", "size-track");
      var bar = el("div", "size-bar");
      bar.style.setProperty("--w", Math.min(100, (b.sizeKg / SIZE_MAX) * 100) + "%");
      bar.setAttribute("role", "presentation");
      track.appendChild(bar);
      li.appendChild(head);
      li.appendChild(track);
      list.appendChild(li);
    });
  }

  function renderCards() {
    var grid = document.getElementById("bearGrid");
    BEARS.forEach(function (b) {
      var card = el("article", "bear-card");
      card.id = "bear-" + b.id;
      card.style.setProperty("--tint", b.tint);

      var stage = el("div", "bear-stage");
      var toggle = el("button", "meet-btn");
      toggle.type = "button";
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", "Say hi to the " + b.common.toLowerCase());
      toggle.innerHTML = bearSVG(b.id, false);
      stage.appendChild(toggle);
      var bubble = el("p", "bubble", b.greeting);
      bubble.hidden = true;
      bubble.setAttribute("aria-live", "polite");
      stage.appendChild(bubble);
      card.appendChild(stage);

      var head = el("div", "card-head");
      var titles = el("div");
      titles.appendChild(el("h3", "card-title", b.common));
      titles.appendChild(el("p", "latin", b.latin));
      head.appendChild(titles);
      head.appendChild(statusBadge(b.status));
      card.appendChild(head);

      var dl = el("dl", "facts");
      [["Lives", b.range], ["Size", b.size], ["Diet", b.diet]].forEach(function (pair) {
        dl.appendChild(el("dt", null, pair[0]));
        dl.appendChild(el("dd", null, pair[1]));
      });
      card.appendChild(dl);

      var fact = el("p", "fact");
      fact.appendChild(el("strong", null, "Delight: "));
      fact.appendChild(document.createTextNode(b.fact));
      card.appendChild(fact);

      if (b.statusNote) card.appendChild(el("p", "status-note", b.statusNote));

      var srcs = el("p", "sources-line");
      srcs.appendChild(el("span", null, "Sources: "));
      b.sources.forEach(function (s, i) {
        var a = el("a", null, s[0]);
        a.href = s[1];
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        srcs.appendChild(a);
        if (i < b.sources.length - 1) srcs.appendChild(document.createTextNode(" · "));
      });
      card.appendChild(srcs);

      toggle.addEventListener("click", function () {
        var awake = toggle.getAttribute("aria-pressed") !== "true";
        toggle.setAttribute("aria-pressed", String(awake));
        toggle.innerHTML = bearSVG(b.id, awake);
        card.classList.toggle("is-awake", awake);
        bubble.hidden = !awake;
      });

      grid.appendChild(card);
    });
  }

  // Content is hidden only after this script has armed the reveal. If JS fails, reduced motion
  // is set, or IntersectionObserver is missing, everything stays visible.
  // Two independent triggers reveal a section: the observer (threshold 0, so any sliver of a tall
  // section counts) and a plain rectangle check on load, scroll and resize, which does not depend
  // on the observer firing at all.
  function revealOnScroll() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;
    var targets = Array.prototype.slice.call(document.querySelectorAll(".block, .hero"));
    if (!targets.length) return;

    function show(t) {
      t.classList.add("is-in");
    }

    var io;
    try {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting || e.intersectionRatio > 0) {
            show(e.target);
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0 });
    } catch (err) {
      return;
    }

    function sweep() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      targets.forEach(function (t) {
        if (t.classList.contains("is-in")) return;
        var r = t.getBoundingClientRect();
        // Reveal once the section's top has reached the viewport, including sections already passed.
        if (r.top < vh) {
          show(t);
          io.unobserve(t);
        }
      });
    }

    var queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; sweep(); });
    }

    targets.forEach(function (t) { t.classList.add("reveal"); io.observe(t); });
    document.documentElement.classList.add("js-reveal");
    sweep();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("load", sweep);
  }

  renderHero();
  renderSize();
  renderCards();
  revealOnScroll();
})();
