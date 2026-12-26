(function () {
  "use strict";

  var BEARS = window.BEARS || [];
  var SOURCES = window.SOURCES || {};
  var QUIZ = window.QUIZ || [];
  var CAL = window.CAL_BEAR || null;
  var SIZE_MAX = 600;

  var INK = "#1f2a24";
  var CREAM = "#f6ecd6";

  // Per-species illustration colours and marks. Original drawings, no photos traced.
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

    var armClass = awake ? ' class="arm-wave"' : '';
    parts.push('<g' + armClass + '><ellipse cx="88" cy="80" rx="8" ry="15" transform="rotate(-25 88 80)" fill="' + (k.arms || k.body) + '" ' + s + '/></g>');

    parts.push('<circle cx="37" cy="30" r="9" fill="' + k.ear + '" ' + s + '/>');
    parts.push('<circle cx="83" cy="30" r="9" fill="' + k.ear + '" ' + s + '/>');
    if (k.patches) {
      parts.push('<circle cx="37" cy="30" r="9" fill="' + INK + '"/>');
      parts.push('<circle cx="83" cy="30" r="9" fill="' + INK + '"/>');
    }

    if (k.mane) {
      parts.push('<circle cx="60" cy="50" r="27" fill="' + k.head + '" ' + s + '/>');
    } else {
      parts.push('<circle cx="60" cy="48" r="25" fill="' + k.head + '" ' + s + '/>');
    }

    if (k.patches) {
      parts.push('<ellipse cx="46" cy="46" rx="8" ry="7" transform="rotate(-25 46 46)" fill="' + INK + '"/>');
      parts.push('<ellipse cx="74" cy="46" rx="8" ry="7" transform="rotate(25 74 46)" fill="' + INK + '"/>');
    }
    if (k.glasses) {
      parts.push('<path d="M40 44 Q46 36 52 44" fill="none" stroke="' + CREAM + '" stroke-width="3.4" stroke-linecap="round"/>');
      parts.push('<path d="M68 44 Q74 36 80 44" fill="none" stroke="' + CREAM + '" stroke-width="3.4" stroke-linecap="round"/>');
      parts.push('<path d="M52 50 Q60 46 68 50" fill="none" stroke="' + CREAM + '" stroke-width="2" stroke-linecap="round" opacity=".7"/>');
    }

    if (k.snout) {
      parts.push('<ellipse cx="60" cy="62" rx="17" ry="13" fill="' + k.muzzle + '" ' + s + '/>');
    } else {
      parts.push('<ellipse cx="60" cy="59" rx="13" ry="10" fill="' + k.muzzle + '" ' + s + '/>');
    }
    if (k.chin) {
      parts.push('<path d="M52 66 Q60 72 68 66" fill="none" stroke="' + CREAM + '" stroke-width="4" stroke-linecap="round"/>');
    }

    parts.push('<ellipse cx="60" cy="55" rx="5" ry="3.6" fill="' + k.nose + '"/>');
    parts.push('<path d="M60 58.5 V63" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>');
    parts.push('<path d="M55 63.5 Q60 68 65 63.5" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>');

    if (awake) {
      parts.push('<circle cx="50" cy="44" r="3.4" fill="' + INK + '"/>');
      parts.push('<circle cx="70" cy="44" r="3.4" fill="' + INK + '"/>');
      parts.push('<circle cx="51" cy="43" r="1" fill="#fff"/>');
      parts.push('<circle cx="71" cy="43" r="1" fill="#fff"/>');
    } else {
      parts.push('<path d="M46 45 Q50 41 54 45" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>');
      parts.push('<path d="M66 45 Q70 41 74 45" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>');
    }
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

  // Link a list of source keys, separated by middots. Works for SOURCES and CAL sources.
  function sourceLinks(container, keys, lookup) {
    keys.forEach(function (key, i) {
      var src = lookup[key];
      if (!src) return;
      var a = el("a", null, src.label);
      a.href = src.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      container.appendChild(a);
      if (i < keys.length - 1) container.appendChild(document.createTextNode(" · "));
    });
    return container;
  }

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
      bar.setAttribute("aria-hidden", "true");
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

      var head = el("div", "card-head");
      var titles = el("div");
      titles.appendChild(el("h3", "card-title", b.common));
      titles.appendChild(el("p", "latin", b.latin));
      head.appendChild(titles);
      head.appendChild(statusBadge(b.status));
      card.appendChild(head);

      var media = el("div", "bear-media");

      // Illustration with tap-to-meet
      var stage = el("div", "bear-stage");
      var toggle = el("button", "meet-btn");
      toggle.type = "button";
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", "Say hi to the " + b.common.toLowerCase() + " illustration");
      toggle.innerHTML = bearSVG(b.id, false);
      stage.appendChild(toggle);
      var bubble = el("p", "bubble", b.greeting);
      bubble.hidden = true;
      bubble.setAttribute("aria-live", "polite");
      stage.appendChild(bubble);
      media.appendChild(stage);

      // Real photo with credit
      var p = b.photo;
      var fig = el("figure", "photo");
      var img = el("img");
      img.src = p.file;
      img.width = p.w;
      img.height = p.h;
      img.alt = p.alt;
      img.loading = "lazy";
      img.decoding = "async";
      fig.appendChild(img);
      var cap = el("figcaption", "credit");
      cap.appendChild(document.createTextNode("Photo: " + p.credit + ", " + p.place + ". Licence "));
      var lic = el("a", null, p.license);
      lic.href = p.licenseUrl;
      lic.target = "_blank";
      lic.rel = "noopener noreferrer";
      cap.appendChild(lic);
      cap.appendChild(document.createTextNode(" · "));
      var src = el("a", null, "Wikimedia Commons");
      src.href = p.source;
      src.target = "_blank";
      src.rel = "noopener noreferrer";
      cap.appendChild(src);
      fig.appendChild(cap);
      media.appendChild(fig);

      card.appendChild(media);

      // "You're this bear if…"
      var youre = el("div", "youre");
      youre.appendChild(el("p", "youre-line", b.youre.line));
      var why = el("p", "youre-why");
      why.appendChild(el("strong", null, "Why: "));
      why.appendChild(document.createTextNode(b.youre.why));
      youre.appendChild(why);
      card.appendChild(youre);

      var dl = el("dl", "facts");
      [["Lives", b.range], ["Size", b.size], ["Diet", b.diet]].forEach(function (pair) {
        dl.appendChild(el("dt", null, pair[0]));
        dl.appendChild(el("dd", null, pair[1]));
      });
      card.appendChild(dl);

      card.appendChild(el("h4", "subhead", "Fun facts, sourced"));
      var ul = el("ul", "facts-list");
      b.facts.forEach(function (f) {
        var li = el("li");
        li.appendChild(document.createTextNode(f.text + " "));
        var a = el("a", "cite", "[" + (SOURCES[f.src] ? SOURCES[f.src].label.split(":")[0] : "source") + "]");
        a.href = SOURCES[f.src].url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", "Source for this fact: " + SOURCES[f.src].label);
        li.appendChild(a);
        ul.appendChild(li);
      });
      card.appendChild(ul);

      var statusLine = el("p", "status-line");
      statusLine.appendChild(el("strong", null, "IUCN Red List: " + b.status + ". "));
      statusLine.appendChild(document.createTextNode(b.statusNote + " "));
      var sa = el("a", null, "IUCN page");
      sa.href = SOURCES[b.statusKey].url;
      sa.target = "_blank";
      sa.rel = "noopener noreferrer";
      statusLine.appendChild(sa);
      card.appendChild(statusLine);

      var srcs = el("p", "sources-line");
      srcs.appendChild(el("span", null, "Sources: "));
      sourceLinks(srcs, b.sources, SOURCES);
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

  // Quiz: one fieldset per question, native radios for keyboard use.
  function renderQuiz() {
    var wrap = document.getElementById("quizQuestions");
    QUIZ.forEach(function (qu, qi) {
      var fs = el("fieldset", "quiz-q");
      var lg = el("legend", "quiz-legend", (qi + 1) + ". " + qu.q);
      fs.appendChild(lg);
      qu.options.forEach(function (opt, oi) {
        var id = "q" + qi + "-" + oi;
        var label = el("label", "quiz-opt");
        var input = el("input");
        input.type = "radio";
        input.name = "q" + qi;
        input.value = String(oi);
        input.id = id;
        input.required = true;
        label.appendChild(input);
        label.appendChild(el("span", null, opt.label));
        fs.appendChild(label);
      });
      wrap.appendChild(fs);
    });
  }

  function handleQuiz(form, result) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var tally = {};
      var picks = [];
      var allAnswered = true;
      QUIZ.forEach(function (qu, qi) {
        var checked = form.querySelector('input[name="q' + qi + '"]:checked');
        if (!checked) { allAnswered = false; return; }
        var opt = qu.options[Number(checked.value)];
        tally[opt.bear] = (tally[opt.bear] || 0) + 1;
        picks.push(opt);
      });
      if (!allAnswered) {
        result.hidden = false;
        result.textContent = "Please answer every question so we can match you to a bear.";
        result.focus();
        return;
      }

      // Winner: most picks, ties go to the earlier bear in BEARS.
      var best = null;
      BEARS.forEach(function (b) {
        var n = tally[b.id] || 0;
        if (!best || n > best.n) best = { bear: b, n: n };
      });
      var bear = best.bear;

      result.hidden = false;
      result.innerHTML = "";
      var wrapper = el("div", "result-card");
      wrapper.style.setProperty("--tint", bear.tint);
      var art = el("div", "result-art");
      art.innerHTML = bearSVG(bear.id, true);
      wrapper.appendChild(art);
      var body = el("div", "result-body");
      body.appendChild(el("p", "result-kicker", "Your bear is"));
      body.appendChild(el("h3", "result-title", bear.common));
      body.appendChild(el("p", "youre-line", bear.youre.line));
      body.appendChild(el("p", "result-why-head", "Why it fits you:"));
      var ul = el("ul", "result-why");
      picks.filter(function (p) { return p.bear === bear.id; }).forEach(function (p) {
        ul.appendChild(el("li", null, p.why.charAt(0).toUpperCase() + p.why.slice(1) + "."));
      });
      if (!ul.children.length) ul.appendChild(el("li", null, bear.youre.why));
      body.appendChild(ul);
      var link = el("a", "btn btn-ghost", "Meet the " + bear.common.toLowerCase());
      link.href = "#bear-" + bear.id;
      body.appendChild(link);
      wrapper.appendChild(body);
      result.appendChild(wrapper);
      result.focus();
    });
  }

  function renderCal() {
    if (!CAL) return;
    var jokes = document.getElementById("calJokes");
    CAL.jokes.forEach(function (j) { jokes.appendChild(el("li", null, j)); });
    var facts = document.getElementById("calFacts");
    CAL.facts.forEach(function (f) {
      var li = el("li");
      li.appendChild(document.createTextNode(f.text + " "));
      var a = el("a", "cite", "[" + CAL.sources[f.src].label.split(":")[0] + "]");
      a.href = CAL.sources[f.src].url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.appendChild(a);
      facts.appendChild(li);
    });
    var srcs = document.getElementById("calSources");
    srcs.appendChild(el("span", null, "Sources: "));
    sourceLinks(srcs, Object.keys(CAL.sources), CAL.sources);
  }

  // Sources list: every key used on the page, once each.
  function renderSources() {
    var used = {};
    BEARS.forEach(function (b) {
      used[b.statusKey] = true;
      b.sources.forEach(function (k) { used[k] = true; });
      b.facts.forEach(function (f) { used[f.src] = true; });
    });
    var list = document.getElementById("sourceList");
    Object.keys(SOURCES).filter(function (k) { return used[k]; }).forEach(function (k) {
      var li = el("li");
      var a = el("a", null, SOURCES[k].label);
      a.href = SOURCES[k].url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      li.appendChild(a);
      list.appendChild(li);
    });
    if (CAL) {
      Object.keys(CAL.sources).forEach(function (k) {
        var li = el("li");
        var a = el("a", null, CAL.sources[k].label);
        a.href = CAL.sources[k].url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        li.appendChild(a);
        list.appendChild(li);
      });
    }
  }

  // Reveal sections on scroll. Content is hidden only once the script has armed the reveal
  // (html.js-reveal). A failed script or a missing IntersectionObserver leaves everything visible.
  // Threshold 0 counts any sliver of a tall section, and a rectangle check on load, scroll and
  // resize reveals sections without depending on the observer firing.
  function revealOnScroll() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;
    var targets = Array.prototype.slice.call(document.querySelectorAll(".block, .hero"));
    if (!targets.length) return;

    function show(t) { t.classList.add("is-in"); }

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
  renderQuiz();
  handleQuiz(document.getElementById("quizForm"), document.getElementById("quizResult"));
  document.getElementById("quizReset").addEventListener("click", function () {
    var r = document.getElementById("quizResult");
    r.hidden = true;
    r.innerHTML = "";
  });
  renderCal();
  renderSources();
  revealOnScroll();
})();
