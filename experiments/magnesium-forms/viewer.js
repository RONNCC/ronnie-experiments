/* Interactive 3D structures viewer for the magnesium forms page.
 * Renders window.MG_STRUCTURES (structures.js) with a pinned, vendored
 * three.js build. Fails soft: any error shows a plain fallback message.
 */
(function () {
  "use strict";

  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ELEMENTS = {
    Mg: { color: 0x3f9d6e, radius: 0.5 },
    O:  { color: 0xd64545, radius: 0.42 },
    C:  { color: 0x3d3d3d, radius: 0.45 },
    N:  { color: 0x4a6fd4, radius: 0.42 },
    H:  { color: 0xe9e9e9, radius: 0.24 }
  };
  var BOND_RADIUS = 0.09;

  var FORMS = [
    {
      id: "oxide", tab: "Oxide", data: "oxide", heading: null,
      text: "Periclase (MgO). There is no separate molecule: ions repeat in a cubic lattice. This is a 27-ion piece of it.",
      sources: [{ href: "https://www.crystallography.net/cod/9000490.html", label: "Crystallography Open Database, periclase COD 9000490" }]
    },
    {
      id: "glycinate", tab: "Bisglycinate", data: "glycinate", heading: null,
      text: "Magnesium bisglycinate dihydrate: one Mg held by two glycine molecules and two waters (one published crystal form).",
      sources: [{ href: "https://patents.google.com/patent/US9394318B2/en", label: "Patent US9394318B2" }]
    },
    {
      id: "citrate", tab: "Citrate", data: "citrate", heading: null,
      text: "Trimagnesium citrate decahydrate, one formula unit (DFT-optimised version of Johnson's 1965 crystal structure). Some bonds to neighbouring units are not drawn. Supplements may use other citrate salts or hydrates.",
      sources: [{ href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7534234/", label: "PMC7534234" }]
    },
    {
      id: "malate", tab: "Malate", data: "malate", heading: null,
      text: "A fragment of one magnesium malate trihydrate crystal. In the solid the malates link to further Mg ions, so this is not a standalone molecule. Other malate hydrates exist.",
      sources: [{ href: "https://www.crystallography.net/cod/4108895.html", label: "Crystallography Open Database, COD 4108895" }]
    },
    {
      id: "stearate", tab: "Stearate", data: "stearate", heading: null,
      text: "A fragment of magnesium stearate trihydrate: one Mg with the long stearate chains and waters around it. Water hydrogens are not in the source. In the crystal it continues into neighbouring units.",
      sources: [{ href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10410307/", label: "PMC10410307" }]
    },
    {
      id: "sucrosomial", tab: "Sucrosomial", data: "oxide", heading: "No single structure",
      text: "Sucrosomial magnesium is a formulation, not one molecule: magnesium oxide inside a phospholipid and sucrose ester coating. Only the oxide core has a defined structure, shown here. The coating is not drawn.",
      sources: [
        { href: "https://www.crystallography.net/cod/9000490.html", label: "oxide core: COD 9000490" },
        { href: "https://pubmed.ncbi.nlm.nih.gov/29630135/", label: "sucrosomial study: Brilli et al. 2018, PubMed 29630135" }
      ]
    }
  ];

  var canvas = document.getElementById("viewerCanvas");
  var wrap = document.getElementById("viewerWrap");
  var fallback = document.getElementById("viewerFallback");
  var controls = document.getElementById("viewerControls");
  var tabsEl = document.getElementById("viewerTabs");
  var headingEl = document.getElementById("viewerHeading");
  var textEl = document.getElementById("viewerText");
  var srcEl = document.getElementById("viewerSrc");
  var resetBtn = document.getElementById("resetView");
  var hideH = document.getElementById("hideHydrogens");

  function showFallback() {
    if (wrap) wrap.hidden = true;
    if (controls) controls.hidden = true;
    if (fallback) fallback.hidden = false;
  }

  function setInfo(form) {
    if (headingEl) {
      headingEl.hidden = !form.heading;
      if (form.heading) headingEl.textContent = form.heading;
    }
    textEl.textContent = form.text;
    srcEl.textContent = "";
    var label = document.createElement("span");
    label.textContent = "Source: ";
    srcEl.appendChild(label);
    form.sources.forEach(function (s, i) {
      if (i > 0) srcEl.appendChild(document.createTextNode(" · "));
      var a = document.createElement("a");
      a.href = s.href;
      a.textContent = s.label;
      srcEl.appendChild(a);
    });
  }

  function init(THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) {
      showFallback();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x9a938a, 1.0));
    var key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(6, 9, 7);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-6, -4, -8);
    scene.add(fill);

    var model = new THREE.Group();
    scene.add(model);

    var sphereGeos = {};
    var bondGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
    var atomMats = {};
    var bondMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: 0.55, metalness: 0.0 });
    Object.keys(ELEMENTS).forEach(function (el) {
      sphereGeos[el] = new THREE.SphereGeometry(ELEMENTS[el].radius, 24, 18);
      atomMats[el] = new THREE.MeshStandardMaterial({ color: ELEMENTS[el].color, roughness: 0.32, metalness: 0.05 });
    });

    var hMeshes = [];   // meshes to hide when hydrogens are hidden
    var homeDistance = 12, homeRadius = 1;
    var homeDir = new THREE.Vector3(0, 0.35, 1).normalize();
    var userZoomed = false;
    var spinning = !REDUCED;

    // Fit the camera so the model's bounding sphere, atoms plus their radii,
    // stays fully inside the view at default zoom in both fov axes, at any rotation.
    function fitDistance(aspect) {
      var fovY = camera.fov * Math.PI / 180;
      var fovX = 2 * Math.atan(Math.tan(fovY / 2) * aspect);
      return Math.max(homeRadius / Math.sin(fovY / 2), homeRadius / Math.sin(fovX / 2)) * 1.08;
    }
    var current = FORMS[0];

    function clearModel() {
      while (model.children.length) {
        var c = model.children.pop();
        scene.remove(c);
      }
      model.remove.apply(model, model.children.slice());
      hMeshes = [];
    }

    function buildModel(key) {
      clearModel();
      var data = window.MG_STRUCTURES[key];
      var pts = data.atoms.map(function (a) { return new THREE.Vector3(a[1], a[2], a[3]); });
      var center = new THREE.Vector3();
      pts.forEach(function (p) { center.add(p); });
      center.divideScalar(pts.length);
      var radius = 0;
      data.atoms.forEach(function (a, i) {
        radius = Math.max(radius, pts[i].distanceTo(center) + ELEMENTS[a[0]].radius);
      });

      var up = new THREE.Vector3(0, 1, 0);
      data.atoms.forEach(function (a, i) {
        var el = a[0];
        var m = new THREE.Mesh(sphereGeos[el], atomMats[el]);
        m.position.copy(pts[i]).sub(center);
        model.add(m);
        if (el === "H") hMeshes.push(m);
      });
      data.bonds.forEach(function (b) {
        var a = pts[b[0]].clone().sub(center);
        var c = pts[b[1]].clone().sub(center);
        var dir = c.clone().sub(a);
        var len = dir.length();
        var m = new THREE.Mesh(bondGeo, bondMat);
        m.scale.set(BOND_RADIUS, len, BOND_RADIUS);
        m.position.copy(a).add(c).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(up, dir.normalize());
        model.add(m);
        if (data.atoms[b[0]][0] === "H" || data.atoms[b[1]][0] === "H") hMeshes.push(m);
      });

      homeRadius = radius;
      homeDistance = fitDistance(camera.aspect || 1);
      resetView();
      applyHydrogenToggle();
    }

    function resetView() {
      camera.position.copy(homeDir).multiplyScalar(homeDistance);
      camera.lookAt(0, 0, 0);
      model.rotation.set(0.35, -0.6, 0);
    }

    function applyHydrogenToggle() {
      var hide = hideH && hideH.checked;
      hMeshes.forEach(function (m) { m.visible = !hide; });
    }

    // ---- controls: drag rotate, wheel and pinch zoom, auto spin ----
    var pointers = new Map();
    var lastPinch = 0;

    canvas.addEventListener("pointerdown", function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) { lastPinch = 0; }
      spinning = false;
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        model.rotation.y += dx * 0.006;
        model.rotation.x = Math.max(-1.5, Math.min(1.5, model.rotation.x + dy * 0.006));
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinch > 0) { userZoomed = true; zoomBy(lastPinch / d); }
        lastPinch = d;
      }
    });
    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinch = 0;
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      spinning = false;
      userZoomed = true;
      zoomBy(1 + Math.sign(e.deltaY) * 0.08);
    }, { passive: false });

    function zoomBy(f) {
      var d = camera.position.length() * f;
      d = Math.max(homeRadius * 1.1, Math.min(homeRadius * 7, d));
      camera.position.setLength(d);
    }

    if (resetBtn) resetBtn.addEventListener("click", function () { userZoomed = false; resetView(); });
    if (hideH) hideH.addEventListener("change", applyHydrogenToggle);

    // ---- tabs ----
    if (tabsEl) {
      var buttons = Array.prototype.slice.call(tabsEl.querySelectorAll("button[data-form]"));
      buttons.forEach(function (b) {
        b.addEventListener("click", function () {
          buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          current = FORMS.filter(function (f) { return f.id === b.getAttribute("data-form"); })[0] || FORMS[0];
          buildModel(current.data);
          setInfo(current);
        });
      });
    }

    // ---- sizing ----
    function resize() {
      var w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      homeDistance = fitDistance(camera.aspect);
      if (!userZoomed) {
        camera.position.copy(homeDir).multiplyScalar(homeDistance);
        camera.lookAt(0, 0, 0);
      }
    }
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(wrap);
    } else {
      window.addEventListener("resize", resize);
    }
    resize();

    buildModel(current.data);
    setInfo(current);

    var prev = performance.now();
    function tick(now) {
      var dt = Math.min((now - prev) / 1000, 0.1);
      prev = now;
      if (spinning) model.rotation.y += 0.35 * dt;
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (!canvas || !wrap || !window.MG_STRUCTURES) { showFallback(); return; }
  import("./vendor/three.module.min.js")
    .then(function (mod) { init(mod); })
    .catch(function () { showFallback(); });
})();
