/* Inside a Slurm Scheduler
 * Vanilla JavaScript. No dependencies, no network calls, nothing stored.
 * Every number on the page is synthetic and every simulator is a teaching
 * model, not Slurm's real algorithm.
 */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const round = (value, places = 0) => {
    const factor = 10 ** places;
    return Math.round(value * factor) / factor;
  };
  const escapeHtml = (text) =>
    String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  const formatHours = (h) => `${round(h, 2)} h`;

  /* ---------------------------------------------------------
   * Navigation and reveals
   * ------------------------------------------------------- */

  function initNav() {
    const rail = $("#navRail");
    const toggle = $("#navToggle");
    if (!rail || !toggle) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      rail.classList.toggle("is-open", open);
      toggle.setAttribute("aria-label", open ? "Close section menu" : "Open section menu");
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    rail.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });

    if (!("IntersectionObserver" in window)) return;

    const links = $$("a", rail);
    const sections = links
      .map((link) => $(link.getAttribute("href")))
      .filter(Boolean);

    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (!visible.length) return;
        const id = visible[visible.length - 1].target.id;
        links.forEach((link) => {
          if (link.getAttribute("href") === `#${id}`) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));
  }

  function initReveal() {
    const items = $$(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach((item) => observer.observe(item));
  }

  /* ---------------------------------------------------------
   * Scrollytelling engine
   * ------------------------------------------------------- */

  const figureRenderers = {};

  function initScrolly() {
    $$("[data-scrolly]").forEach((root) => {
      const name = root.getAttribute("data-scrolly");
      const steps = $$(".step", root);
      if (!steps.length) return;
      const canvas = $(".figure-canvas", root);
      const caption = $("figcaption p", root);
      const nav = $(`[data-scrolly-nav="${name}"]`);
      const figureCol = $(".scrolly-figure-col", root);
      if (nav && figureCol) figureCol.appendChild(nav);
      const count = nav ? $("[data-step-count]", nav) : null;
      const prev = nav ? $("[data-step-prev]", nav) : null;
      const next = nav ? $("[data-step-next]", nav) : null;
      let active = 0;
      let lockUntil = 0;

      const render = (index, announce) => {
        active = clamp(index, 0, steps.length - 1);
        if (announce) lockUntil = performance.now() + 900;
        steps.forEach((step, i) => {
          step.classList.toggle("is-active", i === active);
          step.setAttribute("aria-current", i === active ? "step" : "false");
        });
        if (caption) {
          caption.textContent = steps[active].getAttribute("data-caption") || "";
        }
        if (count) count.textContent = `Step ${active + 1} of ${steps.length}`;
        if (prev) prev.disabled = active === 0;
        if (next) next.disabled = active === steps.length - 1;
        if (canvas) {
          canvas.classList.add("is-lit");
          $$("[data-part]", canvas).forEach((part) => part.classList.remove("is-lit"));
          const lit = (steps[active].getAttribute("data-part") || "")
            .split(/\s+/)
            .filter(Boolean);
          lit.forEach((partName) => {
            $$(`[data-part~="${partName}"]`, canvas).forEach((part) => part.classList.add("is-lit"));
          });
        }
        if (figureRenderers[name]) figureRenderers[name](active, announce);
      };

      steps.forEach((step, index) => {
        step.addEventListener("click", (event) => {
          if (event.target.closest("a, code")) return;
          step.scrollIntoView({ block: "center", behavior: prefersReduced ? "auto" : "smooth" });
          render(index, true);
        });
      });

      if (prev) {
        prev.addEventListener("click", () => {
          const target = steps[Math.max(0, active - 1)];
          target.scrollIntoView({ block: "center", behavior: prefersReduced ? "auto" : "smooth" });
          render(active - 1, true);
        });
      }
      if (next) {
        next.addEventListener("click", () => {
          const target = steps[Math.min(steps.length - 1, active + 1)];
          target.scrollIntoView({ block: "center", behavior: prefersReduced ? "auto" : "smooth" });
          render(active + 1, true);
        });
      }

      let ticking = false;
      const sync = () => {
        ticking = false;
        if (performance.now() < lockUntil) return;
        const anchor = window.innerHeight * 0.42;
        let best = active;
        let bestDistance = Infinity;
        steps.forEach((step, index) => {
          const rect = step.getBoundingClientRect();
          const center = (rect.top + rect.bottom) / 2;
          const distance = Math.abs(center - anchor);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        });
        if (best !== active) render(best, false);
      };
      const requestSync = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(sync);
      };
      window.addEventListener("scroll", requestSync, { passive: true });
      window.addEventListener("resize", requestSync);

      render(0, false);
    });
  }

  /* ---------------------------------------------------------
   * Chapter 2 figure: queue and capacity
   * ------------------------------------------------------- */

  function renderProblemFigure(step) {
    const canvas = $("#problemCanvas");
    if (!canvas) return;

    const queueTotal = 26;
    const gpuNodes = [0, 1];
    const occupancy = [
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 1, 1, 0],
      [1, 1, 0, 0, 1, 1, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0],
      [1, 1, 1, 1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 0, 1, 0, 1, 0, 1],
      [1, 1, 1, 0, 1, 1, 0, 1]
    ];
    const fragmented = step === 3;
    const slots = (nodeIndex) => {
      const pattern = fragmented ? [1, 1, 1, 1, 1, 1, 0, 0] : occupancy[nodeIndex];
      return pattern
        .map((taken) => `<span class="slot ${taken ? "taken" : "free"}"></span>`)
        .join("");
    };

    const nodeCells = Array.from({ length: 8 }, (_, i) => {
      const isGpu = gpuNodes.includes(i);
      const focus = (step === 1 && isGpu) || (step === 3 && !fragmented);
      const gpuSlot = isGpu
        ? `<div class="slot-row" style="margin-top:2px"><span class="slot gpu"></span><span class="slot gpu"></span></div>`
        : "";
      return `
        <div class="node-cell ${focus ? "is-focus" : ""}">
          <b>${isGpu ? `gpu0${i + 1}` : `cpu0${i}`}</b>
          <div class="slot-row">${slots(i)}</div>
          ${gpuSlot}
        </div>`;
    }).join("");

    const insights = [
      `<b>26 jobs waiting.</b> Eight nodes, 64 cores, four GPUs. The queue is long but every job here could fit somewhere eventually.`,
      `<b>The shapes do not match.</b> Five of the waiting jobs want GPUs. Only <b>gpu01</b> and <b>gpu02</b> have them, and one of those is full. A request for four GPUs cannot be spread over four nodes.`,
      `<b>An allocation is a lease.</b> The four jobs now running will hold their cores until they end. The scheduler can promise nothing about those cores before then, which is why the time limit is part of the request.`,
      `<b>Eight free cores, zero usable.</b> Every node has two free cores. A job that needs four cores on one node cannot start, even though the cluster is 25 percent idle. This is fragmentation.`,
      `<b>Who goes next?</b> ana has used 62 percent of the recent CPU hours, ben 38 percent. A fair share policy puts ben's jobs ahead until the balance moves. It changes the order, not anyone's right to submit.`
    ];

    canvas.innerHTML = `
      <div class="demand-grid">
        <div class="queue-box">
          <h5>Pending</h5>
          <div class="queue-chips">
            ${Array.from({ length: queueTotal }, (_, i) =>
              `<span class="qchip ${i < 6 ? "big" : i < 14 ? "small" : ""}"></span>`
            ).join("")}
          </div>
          <p class="smallprint" style="margin-top:8px">${queueTotal} jobs, 3 users, 64 cores in play</p>
        </div>
        <div>
          <p class="node-grid-head">8 nodes, 8 cores each, 2 with GPUs</p>
          <div class="node-grid">${nodeCells}</div>
        </div>
      </div>
      <div class="demand-readout">${insights[step] || insights[0]}</div>
      ${
        step === 4
          ? `<div class="policy-bars">
              <div class="policy-row"><span>ana</span><span class="policy-track"><span class="pa" style="width:62%"></span></span><span>62%</span></div>
              <div class="policy-row"><span>ben</span><span class="policy-track"><span class="pb" style="width:38%"></span></span><div style="display:flex;justify-content:flex-end">38%</div></div>
            </div>`
          : ""
      }
    `;
  }
  figureRenderers.problem = renderProblemFigure;

  function initLoadLab() {
    const arrivals = $("#arrivals");
    const hours = $("#jobHours");
    if (!arrivals || !hours) return;
    const mixButtons = $$("[data-mix]");
    let mix = "mixed";
    const coresPerJob = { small: 1, mixed: 4, large: 16 };

    const render = () => {
      const a = Number(arrivals.value);
      const h = Number(hours.value);
      const cores = coresPerJob[mix];
      const offered = a * cores * h;
      const load = offered / 64;

      $("#arrivalsOut").textContent = String(a);
      $("#jobHoursOut").textContent = `${h} h`;
      $("#loadOffered").textContent = `${offered} core-hours per hour`;
      $("#loadRatio").textContent = `${round(load, 2)}x`;

      let verdict;
      let why;
      if (load < 0.85) {
        verdict = "Capacity to spare";
        why =
          "Offered work fits inside 64 cores. Most jobs should start soon, though a big job can still wait for the right shape of hole.";
      } else if (load < 1) {
        verdict = "Nearly full";
        why =
          "The cluster can just about keep up, so the queue is sensitive to shape. One large or long job can block the only hole big enough for the next job.";
      } else {
        verdict = "Over capacity";
        why =
          "Offered work is more than the hardware can deliver. The queue grows until demand drops, and priority decides who waits longest.";
      }
      if (mix === "large" && load > 0.5) {
        why +=
          " Large jobs also fragment the nodes: free cores scattered across machines cannot host a job that needs them together.";
      }
      $("#loadVerdict").textContent = verdict;
      $("#loadWhy").textContent = why;
    };

    arrivals.addEventListener("input", render);
    hours.addEventListener("input", render);
    mixButtons.forEach((button) => {
      button.addEventListener("click", () => {
        mix = button.getAttribute("data-mix");
        mixButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        render();
      });
    });
    render();
  }

  /* ---------------------------------------------------------
   * Chapter 3: sbatch builder
   * ------------------------------------------------------- */

  const PARTITIONS = {
    batch: { name: "batch", maxHours: 48, maxNodes: 8, nodeMem: 256, gpus: 0, cores: 64 },
    gpu: { name: "gpu", maxHours: 24, maxNodes: 4, nodeMem: 512, gpus: 4, cores: 64 },
    debug: { name: "debug", maxHours: 0.5, maxNodes: 2, nodeMem: 128, gpus: 0, cores: 32 }
  };

  const QOS_TIME_CAP = { normal: 24, high: 24, debug: 0.5 };

  function formatLimit(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}:${String(m).padStart(2, "0")}:00`;
  }

  function initBuilder() {
    const root = $("#optName") ? $("#optName").closest(".lab") : null;
    if (!root) return;

    const controls = {
      name: $("#optName"),
      partition: $("#optPartition"),
      account: $("#optAccount"),
      qos: $("#optQos"),
      nodes: $("#optNodes"),
      ntasks: $("#optNtasks"),
      cpus: $("#optCpus"),
      mem: $("#optMem"),
      gres: $("#optGres"),
      minutes: $("#optMinutes"),
      array: $("#optArray"),
      arrayCount: $("#optArrayCount"),
      throttle: $("#optThrottle"),
      dep: $("#optDep"),
      exclusive: $("#optExclusive"),
      output: $("#optOutput")
    };
    let memMode = "node";
    const memButtons = $$("[data-mem]");
    const scriptOut = $("#scriptOut");
    const warnOut = $("#warnOut");
    const askOut = $("#askOut");
    const copyButton = $("#copyScript");

    const highlightFlag = (key) => {
      $$(".flag-row").forEach((row) => row.classList.remove("is-hot"));
      if (!key) return;
      const row = $(`.flag-row[data-flag="${key}"]`);
      if (row) row.classList.add("is-hot");
    };

    const memModeLabel = $("#memLabel");
    const memOut = $("#memOut");
    const arrayRow = $("#arrayRow");
    const throttleRow = $("#throttleRow");
    const askRows = () => {
      const partition = PARTITIONS[controls.partition.value];
      const nodes = Number(controls.nodes.value);
      const ntasks = Number(controls.ntasks.value);
      const cpus = Number(controls.cpus.value);
      const gpus = Number(controls.gres.value);
      const minutes = Number(controls.minutes.value);
      const isArray = controls.array.checked;
      const count = isArray ? Number(controls.arrayCount.value) : 1;
      const mem = Number(controls.mem.value);
      const perNodeMem =
        memMode === "node" ? mem : memMode === "cpu" ? mem * Math.ceil((ntasks * cpus) / nodes) : null;
      const cpusPerNode = Math.ceil((ntasks * cpus) / nodes);
      return { partition, nodes, ntasks, cpus, gpus, minutes, isArray, count, mem, perNodeMem, cpusPerNode };
    };

    const render = () => {
      const data = askRows();
      const {
        partition,
        nodes,
        ntasks,
        cpus,
        gpus,
        minutes,
        isArray,
        count,
        mem,
        perNodeMem,
        cpusPerNode
      } = data;

      // controls that only matter in some modes
      arrayRow.hidden = !isArray;
      throttleRow.hidden = !isArray;
      controls.mem.disabled = memMode === "none";
      $("#arrayOut").textContent = `0-${count - 1}`;
      $("#throttleOut").textContent = `${controls.throttle.value} at once`;
      $("#nodesOut").textContent = String(nodes);
      $("#ntasksOut").textContent = String(ntasks);
      $("#cpusOut").textContent = String(cpus);
      $("#gresOut").textContent = String(gpus);
      $("#timeOut").textContent = formatLimit(minutes);
      memModeLabel.textContent = memMode === "node" ? "Per node" : memMode === "cpu" ? "Per usable CPU" : "Site default";
      memOut.textContent = memMode === "none" ? "site default" : `${mem} GB`;

      const lines = ["#!/bin/bash"];
      const name = controls.name.value.trim() || "train-bert";
      lines.push(`#SBATCH --job-name=${name}`);
      lines.push(`#SBATCH --partition=${controls.partition.value}`);
      lines.push(`#SBATCH --account=${controls.account.value}`);
      lines.push(`#SBATCH --qos=${controls.qos.value}`);
      lines.push(`#SBATCH --nodes=${nodes}`);
      lines.push(`#SBATCH --ntasks=${ntasks}`);
      lines.push(`#SBATCH --cpus-per-task=${cpus}`);
      if (memMode !== "none") {
        lines.push(`#SBATCH --${memMode === "node" ? "mem" : "mem-per-cpu"}=${mem}G`);
      }
      if (gpus > 0) lines.push(`#SBATCH --gres=gpu:a100:${gpus}`);
      lines.push(`#SBATCH --time=${formatLimit(minutes)}`);
      if (isArray) {
        lines.push(`#SBATCH --array=0-${count - 1}%${controls.throttle.value}`);
      }
      if (controls.dep.value !== "none") lines.push(`#SBATCH --dependency=${controls.dep.value}`);
      if (controls.exclusive.checked) lines.push("#SBATCH --exclusive");
      const outputPattern = controls.output.value.trim() || "logs/%x-%j.out";
      lines.push(`#SBATCH --output=${outputPattern}`);
      lines.push("");
      lines.push("# step inside the allocation");
      lines.push(
        isArray
          ? "srun python train.py --seed=${SLURM_ARRAY_TASK_ID}"
          : "srun python train.py"
      );
      scriptOut.textContent = lines.join("\n");

      const arrayText = isArray ? ` (array 0-${count - 1}, ${count} tasks)` : "";
      $("#submitLine").textContent = `Submitted batch job 512884${arrayText}`;

      // What this asks for
      const totalCpus = ntasks * cpus;
      const gpuTotal = gpus * nodes;
      const nodeHours = nodes * (minutes / 60) * count;
      const memText =
        memMode === "none"
          ? "Site default (DefMemPerNode or DefMemPerCPU)"
          : memMode === "node"
          ? `${mem} GB per node`
          : `${mem} GB per usable CPU, about ${perNodeMem} GB per node`;
      askOut.innerHTML = [
        ["Partition", `${partition.name}, maximum ${partition.maxHours} h per job`],
        ["Tasks per job", `${ntasks} task${ntasks === 1 ? "" : "s"} on ${nodes} node${nodes === 1 ? "" : "s"}`],
        ["CPUs", `${totalCpus} CPUs in total, about ${cpusPerNode} per node`],
        ["Memory", memText],
        ["GPUs", gpus > 0 ? `${gpus} per node, ${gpuTotal} in total` : "none"],
        ["Wall time", `${formatLimit(minutes)} (${round(minutes / 60, 2)} h)`],
        ["Worst case", `${count === 1 ? "1 job" : `${count} array tasks`} at ${round(nodeHours, 1)} node-hours total`]
      ]
        .map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`)
        .join("");

      // Warnings
      const warnings = [];
      const add = (level, title, body) => warnings.push({ level, title, body });

      if (gpus > 0 && partition.gpus === 0) {
        add(
          "error",
          "GPUs on a partition with none",
          `The ${partition.name} partition has no GPUs configured, so this request can never fit. Expect a pending job with reason Resources, or a rejection at submission depending on the site.`
        );
      } else if (gpus > partition.gpus) {
        add(
          "error",
          "More GPUs than a node has",
          `These nodes have ${partition.gpus} GPUs each, so ${gpus} per node cannot be satisfied. Use --gres=gpu:${partition.gpus} or fewer, or spread the work over more nodes.`
        );
      }
      if (nodes > partition.maxNodes) {
        add(
          "error",
          "Larger than the partition allows",
          `This partition is limited to ${partition.maxNodes} nodes. The request will not run as written; reduce --nodes or use another partition.`
        );
      }
      if (minutes / 60 > partition.maxHours) {
        add(
          "error",
          "Longer than the partition maximum",
          `The partition maximum is ${partition.maxHours} h. The sbatch documentation says a request above the partition limit is left pending, possibly indefinitely. Shorten --time or use another partition.`
        );
      }
      if (totalCpus > partition.cores * nodes) {
        add(
          "error",
          "More CPUs than the nodes have",
          `${nodes} node${nodes === 1 ? "" : "s"} at ${partition.cores} cores each cannot supply ${totalCpus} CPUs. The job will pend until it fits, which may be never.`
        );
      }
      if (memMode === "node" && mem > partition.nodeMem) {
        add(
          "error",
          "More memory than a node has",
          `These nodes have ${partition.nodeMem} GB each. The sbatch documentation notes that a memory request no node can satisfy is rejected at submission.`
        );
      }
      if (memMode === "cpu") {
        const perNode = mem * (controls.exclusive.checked ? partition.cores : cpusPerNode);
        if (perNode > partition.nodeMem) {
          add(
            "error",
            "The per CPU form multiplies",
            `About ${perNode} GB per node, above the node's ${partition.nodeMem} GB. With --exclusive every CPU on the node counts, so this is a common way to be rejected without noticing.`
          );
        }
      }
      if (controls.exclusive.checked && memMode === "node" && mem < partition.nodeMem) {
        add(
          "warn",
          "Exclusive does not mean all the memory",
          `You get every CPU and GPU on the node but only the ${mem} GB you requested. Use --mem=0 if you want all of the memory.`
        );
      }
      if (controls.exclusive.checked && gpus > 0) {
        add(
          "warn",
          "The GPU request is redundant",
          "With --exclusive you already receive every GPU on the node. Asking for them as well is harmless but misleading."
        );
      }
      if (controls.exclusive.checked && isArray) {
        add(
          "warn",
          "Arrays and whole nodes multiply",
          `${count} array tasks each want ${nodes} whole node${nodes === 1 ? "" : "s"}. That is a lot of hardware to drain through the queue; a throttle or smaller tasks will start sooner.`
        );
      }
      if (isArray && !Number.isFinite(count)) {
        add("error", "Array size missing", "Pick a number of array tasks.");
      }
      if (ntasks < nodes) {
        add(
          "warn",
          "More nodes than tasks",
          `${nodes} nodes but only ${ntasks} task${ntasks === 1 ? "" : "s"}. You reserve nodes that will run nothing. Either raise --ntasks or lower --nodes.`
        );
      }
      if (ntasks % nodes !== 0) {
        add(
          "note",
          "Uneven task distribution",
          `${ntasks} tasks over ${nodes} nodes does not divide evenly. Add --ntasks-per-node if the layout matters to your program.`
        );
      }
      if (!outputPattern.includes("%j") && !outputPattern.includes("%A")) {
        add(
          isArray ? "error" : "warn",
          "One output file for every task",
          isArray
            ? "Without %A or %a, all array tasks write to the same path and overwrite each other. Use logs/%x-%A_%a.out."
            : "A fixed filename is overwritten by every run and every job that uses it. Add %j to the pattern."
        );
      }
      if (outputPattern.includes("/")) {
        add(
          "note",
          "The directory has to exist",
          "Slurm does not create output directories on the node. If the job never writes a file, check this path first."
        );
      }
      if (controls.dep.value.startsWith("afterok")) {
        add(
          "note",
          "Dependencies can hold forever",
          "If job 481203 fails, this job stays pending with reason Dependency. If that job ID does not exist, the submission is rejected. Check the target before you submit."
        );
      }
      if (controls.dep.value === "singleton") {
        add(
          "note",
          "Singleton is name based",
          "Only one running job with this name and user is allowed. A generic name can serialise work you meant to run together."
        );
      }
      if (controls.qos.value === "high" && controls.account.value === "vision-lab") {
        add(
          "warn",
          "QOS may not be allowed for this account",
          "Whether vision-lab may request high is a database policy. If it cannot, the submission is refused or the job pends with a QOS reason. This is entirely site specific."
        );
      }
      if (controls.qos.value === "debug" && minutes / 60 > QOS_TIME_CAP.debug) {
        add(
          "warn",
          "Debug QOS usually has a short cap",
          "This lab's debug policy allows 30 minutes. Longer jobs pends with a QOSMaxWallDurationPerJobLimit style reason."
        );
      }
      if (minutes / 60 > 12 && minutes / 60 <= partition.maxHours) {
        add(
          "note",
          "A generous time limit is a promise",
          "Backfill plans around the declared limit, so a long limit makes the job harder to fit. Ask for what you need, not the maximum."
        );
      }
      if (memMode === "none") {
        add(
          "note",
          "No memory request",
          "The site default applies, configured with DefMemPerNode or DefMemPerCPU. If that default is smaller than your job needs, you find out at OOM time."
        );
      }
      if (gpus > 0 && ntasks === 1 && cpus === 1) {
        add(
          "note",
          "One task with GPUs",
          "A single task gets all the GPUs you asked for on the node. If you meant one process per GPU, raise --ntasks and use --gpus-per-task."
        );
      }

      const order = { error: 0, warn: 1, note: 2, ok: 3 };
      warnings.sort((a, b) => order[a.level] - order[b.level]);
      const shown = warnings.slice(0, 6);
      warnOut.innerHTML = shown.length
        ? shown
            .map(
              (item) =>
                `<li class="warn" data-level="${item.level}"><strong>${escapeHtml(
                  item.title
                )}</strong>${escapeHtml(item.body)}</li>`
            )
            .join("")
        : `<li class="warn" data-level="ok"><strong>No obvious conflict</strong>This request is plausible for the synthetic ${escapeHtml(
            partition.name
          )} partition. Whether it starts today still depends on what is running and on the queue ahead of you.</li>`;

      // highlight the flag row for the control in focus
      const focused = document.activeElement;
      if (focused && focused.id) {
        const map = {
          optName: "job-name",
          optPartition: "partition",
          optAccount: "account",
          optQos: "qos",
          optNodes: "nodes",
          optNtasks: "ntasks",
          optCpus: "cpus-per-task",
          optMem: memMode === "cpu" ? "mem-per-cpu" : "mem",
          optGres: "gres",
          optMinutes: "time",
          optArray: "array",
          optArrayCount: "array",
          optThrottle: "array",
          optDep: "dependency",
          optExclusive: "exclusive",
          optOutput: "output"
        };
        highlightFlag(map[focused.id]);
      }
    };

    Object.values(controls).forEach((control) => {
      if (!control) return;
      control.addEventListener("input", render);
      control.addEventListener("change", render);
      control.addEventListener("focus", render);
    });
    memButtons.forEach((button) => {
      button.addEventListener("click", () => {
        memMode = button.getAttribute("data-mem");
        memButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        render();
      });
    });
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const text = scriptOut.textContent;
        try {
          await navigator.clipboard.writeText(text);
          copyButton.textContent = "Copied";
        } catch (error) {
          const range = document.createRange();
          range.selectNodeContents(scriptOut);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          copyButton.textContent = "Select and copy";
        }
        window.setTimeout(() => {
          copyButton.textContent = "Copy";
        }, 2400);
      });
    }

    render();
  }

  function initModes() {
    const seq = $("#modeSeq");
    if (!seq) return;
    const modes = {
      sbatch: {
        code: "sbatch train.sh\n# Submitted batch job 512884\n\nsqueue -u $USER",
        note:
          "Best for unattended work that can wait. The script runs on the batch host, the first node in the allocation. Add srun lines to use the other nodes.",
        steps: [
          "You run sbatch with a script file.",
          "The controller stores the job, assigns an ID, and sbatch exits.",
          "Later the allocation is granted and the script starts on the batch host.",
          "Any srun inside the script launches steps within that allocation."
        ]
      },
      srun: {
        code: "srun -N2 -n8 --mem=16G ./a.out",
        note:
          "Useful for interactive work and for launching a step inside a running job. Outside an allocation, srun creates one for the step and waits for it.",
        steps: [
          "srun asks for resources and launches tasks now.",
          "With no allocation, it creates one for the step and blocks until the step ends.",
          "Inside a job, it starts a step inside the existing allocation.",
          "The step ends, but the surrounding job may continue."
        ]
      },
      salloc: {
        code: "salloc -N1 --cpus-per-task=4 -t 01:00:00\nsrun hostname\n# exit ends the allocation",
        note:
          "Useful for a shell with several steps. Nothing runs until you call srun. Leaving the shell ends the allocation and everything in it.",
        steps: [
          "salloc gets an allocation and starts a shell.",
          "No tasks run yet.",
          "You launch steps with srun inside the allocation.",
          "When the shell exits, the allocation ends."
        ]
      }
    };

    const buttons = $$("[data-mode]");
    const codeTitle = $("#modeCodeTitle");
    const render = (key) => {
      const mode = modes[key];
      seq.innerHTML = mode.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("");
      $("#modeCode").textContent = mode.code;
      codeTitle.textContent = key;
      $("#modeNote").textContent = mode.note;
      buttons.forEach((button) =>
        button.setAttribute("aria-pressed", String(button.getAttribute("data-mode") === key))
      );
    };
    buttons.forEach((button) => {
      button.addEventListener("click", () => render(button.getAttribute("data-mode")));
    });
    render("sbatch");
  }

  /* ---------------------------------------------------------
   * Chapter 4: job lifecycle
   * ------------------------------------------------------- */

  const JOB_STATES = {
    PD: {
      name: "Pending",
      failure: false,
      elapsed: "0:00",
      explainer:
        "Waiting for an allocation. The scheduler has not found a set of resources that fits, or a higher priority job is ahead.",
      where:
        "squeue -u ana shows the state and a reason. scontrol show job 512884 shows the full request.",
      line: "512884  gpu  train-bert  ana  PD  0:00  2  (Resources)",
      label: "squeue"
    },
    CF: {
      name: "Configuring",
      failure: false,
      elapsed: "0:02",
      explainer:
        "Resources are assigned but not ready. Nodes may be booting, or a site prolog script may still be running. The wait here is setup, not queueing.",
      where:
        "scontrol show job 512884 reports the allocation and a reason for the configuration wait. slurmd logs on the nodes show the prolog.",
      line: "512884  gpu  train-bert  ana  CF  0:02  2  gpu[01-02]",
      label: "squeue"
    },
    R: {
      name: "Running",
      failure: false,
      elapsed: "2:41:07",
      explainer:
        "The allocation exists and slurmstepd is supervising at least one step. cgroup limits, accounting samples and signal handling are live.",
      where:
        "squeue shows the nodes and elapsed time. sstat -j 512884 shows live usage. scontrol show job shows limits.",
      line: "512884  gpu  train-bert  ana  R  2:41  2  gpu[01-02]",
      label: "squeue"
    },
    CG: {
      name: "Completing",
      failure: false,
      elapsed: "3:12:00",
      explainer:
        "The script has ended and the job is cleaning up. The epilog runs, leftover processes are removed, and some processes may still be alive.",
      where:
        "squeue may briefly show CG. The epilog output goes to the node logs, not your job output.",
      line: "512884  gpu  train-bert  ana  CG  3:12  2  gpu[01-02]",
      label: "squeue"
    },
    CD: {
      name: "Completed",
      failure: false,
      elapsed: "3:12:04",
      explainer:
        "All processes ended with exit code zero. The resources are back in the pool and the accounting record is written.",
      where:
        "squeue drops the job. sacct -j 512884 reports the final state and exit code.",
      line: "512884  train-bert  ana  COMPLETED  0:0  3:12:04  2  gpu[01-02]",
      label: "sacct"
    },
    CA: {
      name: "Cancelled",
      failure: false,
      elapsed: "1:07:41",
      explainer:
        "Someone cancelled the job with scancel or an administrative action. Whatever was running is signalled and cleaned up.",
      where:
        "sacct shows CANCELLED and who did it. The job's output file usually ends mid sentence.",
      line: "512884  train-bert  ana  CANCELLED  0:0  1:07:41  2  gpu[01-02]",
      label: "sacct"
    },
    F: {
      name: "Failed",
      failure: true,
      elapsed: "0:04:12",
      explainer:
        "A non zero exit or another failure condition. The allocation was real, the program or its setup was not happy.",
      where:
        "Read the output file, then sacct -j 512884 -o JobID,State,ExitCode,DerivedExitCode. Slurm separates the script's exit code from the job's.",
      line: "512884  train-bert  ana  FAILED  1:2  0:04:12  2  gpu[01-02]",
      label: "sacct"
    },
    TO: {
      name: "Timeout",
      failure: true,
      elapsed: "4:00:00",
      explainer:
        "The job reached its time limit. Tasks received SIGTERM, then SIGKILL after the configured wait. On some sites OverTimeLimit allows a little extra.",
      where:
        "sacct shows TIMEOUT. Compare elapsed with your --time. Check the output for a partial checkpoint.",
      line: "512884  train-bert  ana  TIMEOUT  0:15  4:00:00  2  gpu[01-02]",
      label: "sacct"
    },
    OOM: {
      name: "Out of memory",
      failure: true,
      elapsed: "0:52:18",
      explainer:
        "A memory limit was crossed. With ConstrainRAMSpace the kernel killed processes inside the job's cgroup. Without it, the node itself ran out.",
      where:
        "sacct shows OUT_OF_MEMORY. dmesg on the node has the OOM lines. Check MaxRSS with sacct -o MaxRSS.",
      line: "512884  train-bert  ana  OUT_OF_MEMORY  0:9  0:52:18  2  gpu[01-02]",
      label: "sacct"
    },
    NF: {
      name: "Node failure",
      failure: true,
      elapsed: "1:31:05",
      explainer:
        "A node holding the job failed. If the job allows requeue, it can start again from the beginning with the same job ID. Otherwise it ends here.",
      where:
        "sinfo -R lists the node and the reason it went down. sacct shows NODE_FAIL. Check whether --requeue was set.",
      line: "512884  train-bert  ana  NODE_FAIL  0:0  1:31:05  2  gpu[01-02]",
      label: "sacct"
    }
  };

  const LIFE_ORDER = ["PD", "CF", "R", "CG", "CD"];

  function initLifeLab() {
    const path = $("#statePath");
    if (!path) return;
    const chips = $$(".state-chip", path);
    const badge = $("#jobStateBadge");
    const elapsed = $("#jobElapsed");
    const queueLine = $("#queueLine");
    const explainer = $("#stateExplainer");
    const where = $("#stateWhere");
    const log = $("#eventLog");
    const stepButton = $("#lifeStep");
    const resetButton = $("#lifeReset");
    const branchButtons = $$("[data-event]");
    let state = "PD";
    let submitted = false;
    let entries = [];

    const render = (message) => {
      const info = JOB_STATES[state];
      chips.forEach((chip) => {
        const code = chip.getAttribute("data-state");
        chip.classList.toggle("is-current", code === state);
        chip.classList.remove("is-done");
        if (LIFE_ORDER.includes(code) && LIFE_ORDER.indexOf(code) < LIFE_ORDER.indexOf(state)) {
          chip.classList.add("is-done");
        }
      });
      badge.textContent = `${state} ${info.name}`;
      badge.className = `state-badge${info.failure ? " is-failure" : state === "CA" ? " is-neutral" : ""}`;
      elapsed.textContent = info.elapsed;
      queueLine.textContent = `$ ${info.label === "sacct" ? "sacct -j 512884" : "squeue -j 512884"}\n${info.line}`;
      explainer.textContent = info.explainer;
      where.innerHTML = info.where.replace(/`([^`]+)`/g, "<code>$1</code>");

      if (message) entries = [message, ...entries].slice(0, 3);
      log.innerHTML = entries.length
        ? entries.map((entry) => `<p>${escapeHtml(entry)}</p>`).join("")
        : "<p>Ready. Submit the job, or jump to a failure that can happen while it runs.</p>";

      const terminal = !LIFE_ORDER.includes(state) || state === "CD";
      stepButton.disabled = terminal;
      stepButton.textContent = !submitted ? "Submit the job" : "Step the job";

      branchButtons.forEach((button) => {
        const event = button.getAttribute("data-event");
        let enabled = false;
        if (event === "cancel") enabled = ["PD", "CF", "R", "CG"].includes(state);
        if (event === "timeout" || event === "oom" || event === "nodefail") enabled = ["CF", "R"].includes(state);
        button.disabled = !enabled;
      });
    };

    stepButton.addEventListener("click", () => {
      if (!submitted) {
        submitted = true;
        state = "PD";
        render(
          "t+0:00 sbatch accepted job 512884. State PD, reason Resources. It waits for two gpu nodes."
        );
        return;
      }
      const index = LIFE_ORDER.indexOf(state);
      if (index === -1 || state === "CD") return;
      state = LIFE_ORDER[index + 1];
      const messages = {
        CF: "t+0:02 scheduler found gpu01 and gpu02. State CF: nodes are configured and the prolog runs.",
        R: "t+0:04 slurmd started slurmstepd on both nodes. State R: the step is running inside its cgroups.",
        CG: "t+3:12 the script exited 0. State CG: epilog and cleanup are running.",
        CD: "t+3:12:04 cleanup finished. State CD. The accounting record is written."
      };
      render(messages[state] || `State ${state}.`);
    });

    branchButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const event = button.getAttribute("data-event");
        const messages = {
          timeout:
            "t+4:00:00 the time limit arrived. Tasks received SIGTERM, then SIGKILL. State TO.",
          oom:
            "t+0:52:18 the kernel killed processes in the job's memory cgroup. State OOM.",
          nodefail:
            "t+1:31:05 gpu02 stopped answering. State NF. If the job allows requeue it can start again from the top.",
          cancel: "t+1:07:41 scancel 512884. The job is signalled and cleaned up. State CA."
        };
        state = { timeout: "TO", oom: "OOM", nodefail: "NF", cancel: "CA" }[event] || state;
        render(messages[event]);
      });
    });

    resetButton.addEventListener("click", () => {
      state = "PD";
      submitted = false;
      entries = [];
      render();
      stepButton.textContent = "Submit the job";
    });

    render();
    stepButton.textContent = "Submit the job";
  }

  /* ---------------------------------------------------------
   * Pending reasons
   * ------------------------------------------------------- */

  const SCENARIOS = [
    {
      title: "Reason: Resources",
      body:
        "The resources requested are not available right now, most often because other jobs hold them. Your four node job has to wait for four nodes at once.",
      check:
        "squeue --start -j 512884 estimates a start time, and sinfo -p <partition> shows which nodes are idle, mixed or allocated."
    },
    {
      title: "Reason: Priority",
      body:
        "One or more higher priority jobs exist for this partition. Hardware may even be free; the queue order is the obstacle. Priority is a weighted sum, not just arrival time.",
      check:
        "squeue -o '%i %Q %p %j' shows the priority number. sprio -j 512884 breaks it into factors. sprio -w shows the weights."
    },
    {
      title: "Reason: Dependency",
      body:
        "The job it depends on has not satisfied the condition. If job 481203 failed and the dependency was afterok, it can never be satisfied, and the job will stay pending.",
      check:
        "scontrol show job 512884 shows the dependency. squeue -o '%i %E' lists remaining dependencies. Cancel and resubmit without it if the target failed."
    },
    {
      title: "Reason: AssocGrpCpuLimit",
      body:
        "The association, meaning the user and account record, has reached its aggregate CPU limit. This is a quota, not a shortage. More hardware would not help.",
      check:
        "sacctmgr show assoc user=ana account=nlp-lab shows the limits. sacct -a -o JobID,AllocCPUS,State -S today shows what is consuming them."
    },
    {
      title: "Reason: QOSMaxJobsPerUserLimit",
      body:
        "The job's QOS allows only so many running jobs per user, and you are at the cap. The limit is a site policy, not a cluster wide capacity problem.",
      check:
        "sacctmgr show qos format=Name,MaxJobsPerUser,MaxSubmitJobsPerUser shows the caps. squeue -u ana -t R counts what you already have running."
    },
    {
      title: "Reason: BeginTime",
      body:
        "The job has an earliest start time set with --begin, and that time has not arrived. Nothing about the hardware is preventing it.",
      check:
        "scontrol show job 512884 reports StartTime and the begin time. scontrol update jobid=512884 starttime=now removes the hold, if you are allowed."
    }
  ];

  function initReasons() {
    const buttons = $$("[data-scenario]");
    if (!buttons.length) return;
    const title = $("#reasonTitle");
    const body = $("#reasonBody");
    const check = $("#reasonCheck");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const index = Number(button.getAttribute("data-scenario"));
        const item = SCENARIOS[index];
        if (!item) return;
        title.textContent = item.title;
        body.textContent = item.body;
        check.textContent = item.check;
        buttons.forEach((item2) =>
          item2.setAttribute("aria-pressed", String(item2 === button))
        );
      });
    });
  }

  /* ---------------------------------------------------------
   * Chapter 5: FIFO versus backfill
   * ------------------------------------------------------- */

  function initGantt() {
    const rows = $("#ganttRows");
    if (!rows) return;
    const HORIZON = 16;
    const hoursInput = $("#sHours");
    const nodesInput = $("#sNodes");
    const playButton = $("#ganttPlay");
    const resetButton = $("#ganttReset");
    const why = $("#ganttWhy");
    const metric = $("#ganttMetric");
    const nowText = $("#ganttNow");
    const policyButtons = $$("[data-policy]");
    let policy = "backfill";
    let now = 0;
    let frame = 0;

    const pct = (value) => `${(clamp(value, 0, HORIZON) / HORIZON) * 100}%`;

    const jobsFor = () => {
      const T = Number(hoursInput.value);
      const k = Number(nodesInput.value);
      const fits = k <= 2 && T <= 6;
      const tuneStart = policy === "fifo" ? 8 : fits ? 0 : 8;
      return {
        T,
        k,
        fits,
        tuneStart,
        tuneEnd: tuneStart + T,
        bars: [
          { name: "alpha", cls: "bar-c", start: 0, end: 6, nodes: [0] },
          { name: "beta", cls: "bar-c", start: 0, end: 6, nodes: [1] },
          { name: "sweep", cls: "bar-a", start: 6, end: 8, nodes: [0, 1, 2, 3], reserved: policy === "backfill" },
          {
            name: "tune",
            cls: "bar-b",
            start: tuneStart,
            end: tuneStart + T,
            nodes: policy === "backfill" && fits ? Array.from({ length: k }, (_, i) => i + 2) : Array.from({ length: k }, (_, i) => i)
          }
        ]
      };
    };

    const render = () => {
      const data = jobsFor();
      $("#sHoursOut").textContent = `${data.T} h`;
      $("#sNodesOut").textContent = String(data.k);
      policyButtons.forEach((button) =>
        button.setAttribute("aria-pressed", String(button.getAttribute("data-policy") === policy))
      );

      $("#ganttAxis").innerHTML = [0, 4, 8, 12, 16]
        .map((tick) => `<span class="gantt-tick" style="left:${(tick / HORIZON) * 100}%">${tick}h</span>`)
        .join("");

      const tracks = [];
      rows.innerHTML = [0, 1, 2, 3]
        .map((node) => {
          const bars = data.bars
            .filter((bar) => bar.nodes.includes(node))
            .map((bar) => {
              const left = pct(bar.start);
              const width = pct(bar.end - bar.start);
              const future = bar.start > 0.001;
              const label = bar.end - bar.start >= 2 ? bar.name : "";
              return `<span class="bar ${bar.cls} ${bar.reserved ? "is-reserved" : ""} ${
                bar.name === "tune" ? "is-focus" : ""
              } ${future ? "is-future" : ""}" data-start="${bar.start}" style="left:${left};width:${width}" title="${bar.name} ${bar.start}h to ${bar.end}h" aria-label="${bar.name}, ${bar.start} to ${bar.end} hours">${label}</span>`;
            })
            .join("");
          const grid = [4, 8, 12]
            .map((tick) => `<span class="gridline" style="left:${(tick / HORIZON) * 100}%"></span>`)
            .join("");
          return `<div class="gantt-row">
            <div class="gantt-label">node ${node + 1}</div>
            <div class="gantt-track">${grid}${bars}<span class="nowline" data-node="${node}" style="left:0%"></span></div>
          </div>`;
        })
        .join("");
      tracks.push(...$$(".nowline", rows));

      const usedBefore =
        6 + 6 + (data.tuneStart > 6 ? 8 : 0) + (data.tuneStart === 0 ? data.T * data.k : 0);
      const idleBefore = Math.max(0, 4 * data.tuneStart - usedBefore);
      if (policy === "fifo") {
        why.textContent = `sweep is first in the queue, so tune waits. Nothing starts on the freed nodes until sweep has run, and tune begins at ${data.tuneEnd > HORIZON ? "8 h, past this window" : "8 h"}.`;
        metric.textContent = `tune starts at 8 h. In the first ${data.tuneStart} h the cluster leaves ${round(
          idleBefore,
          0
        )} node-hours idle that tune could have used. sweep still starts at 6 h.`;
      } else if (data.fits) {
        why.textContent = `tune fits on the two nodes that are idle before the reservation, and it ends at ${data.T} h, before sweep's 6 h start. Starting it early takes nothing from sweep.`;
        metric.textContent = `tune starts at 0 h instead of 8 h. Idle node-hours before it runs: 0. sweep still starts at 6 h.`;
      } else {
        why.textContent =
          data.k > 2
            ? `backfill cannot help here: tune wants ${data.k} nodes, and only two are free before the reservation. It would have to take a node held for sweep.`
            : `backfill cannot help here: a ${data.T} h run would cross sweep's 6 h reservation, so it cannot finish before the held time.`;
        metric.textContent = `tune still waits until 8 h. Idle node-hours before it runs: ${round(
          idleBefore,
          0
        )}. sweep still starts at 6 h. Try fewer nodes or a shorter declared time.`;
      }
      setNow(now);
    };

    const setNow = (value) => {
      now = value;
      $$(".nowline", rows).forEach((line) => {
        line.style.left = `${(clamp(now, 0, HORIZON) / HORIZON) * 100}%`;
      });
      $$(".bar", rows).forEach((bar) => {
        bar.classList.toggle("is-future", Number(bar.getAttribute("data-start")) > now + 0.001);
      });
      const data = jobsFor();
      let message = `Hour line at ${round(now, 1)} h. `;
      if (now < 6) message += "alpha and beta are running; nodes 3 and 4 are idle.";
      else if (now < 8)
        message += "sweep now holds all four nodes. Nobody else can start until 8 h.";
      else if (policy === "backfill" && data.fits && now < data.T)
        message += "tune is running in the gap it found; sweep is unaffected.";
      else if (now < data.tuneEnd) message += "tune is running after the top job.";
      else message += "Every job in this window has finished or is still running to the right.";
      nowText.textContent = message;
    };

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    const play = () => {
      stop();
      if (prefersReduced) {
        setNow(HORIZON);
        return;
      }
      now = 0;
      const started = performance.now();
      const duration = 7200;
      const tick = (time) => {
        const progress = clamp((time - started) / duration, 0, 1);
        setNow(progress * HORIZON);
        if (progress < 1) frame = requestAnimationFrame(tick);
        else frame = 0;
      };
      frame = requestAnimationFrame(tick);
    };

    const reset = () => {
      stop();
      setNow(0);
    };

    policyButtons.forEach((button) => {
      button.addEventListener("click", () => {
        policy = button.getAttribute("data-policy");
        stop();
        now = 0;
        render();
      });
    });
    hoursInput.addEventListener("input", () => {
      stop();
      now = 0;
      render();
    });
    nodesInput.addEventListener("input", () => {
      stop();
      now = 0;
      render();
    });
    playButton.addEventListener("click", play);
    resetButton.addEventListener("click", reset);

    render();
  }

  /* ---------------------------------------------------------
   * Priority weights
   * ------------------------------------------------------- */

  function initPriority() {
    const list = $("#prioList");
    if (!list) return;
    const sliders = $$("input[data-weight]");
    const jobs = [
      { name: "epsilon", user: "chen", req: "1 node, 1 GPU", age: 46 / 72, fair: 0.31, size: 0.12, part: 0.6, qos: 0.2, tres: 0.5 },
      { name: "delta", user: "ben", req: "2 nodes", age: 22 / 72, fair: 0.55, size: 0.25, part: 0.3, qos: 0.2, tres: 0 },
      { name: "gamma", user: "ana", req: "4 nodes", age: 12 / 72, fair: 0.72, size: 0.5, part: 0.3, qos: 0.2, tres: 0 },
      { name: "beta", user: "ben", req: "1 node", age: 5 / 72, fair: 0.55, size: 0.12, part: 0.3, qos: 0.2, tres: 0 },
      { name: "alpha", user: "ana", req: "1 node, 1 GPU", age: 1 / 72, fair: 0.72, size: 0.12, part: 0.6, qos: 0.2, tres: 0.5 }
    ];
    const defaults = { age: 1000, fair: 5000, size: 1000, part: 500, qos: 1000, tres: 500 };
    const presets = {
      fair: { age: 1000, fair: 8000, size: 500, part: 300, qos: 500, tres: 200 },
      size: { age: 500, fair: 1000, size: 8000, part: 300, qos: 500, tres: 1000 },
      age: { age: 10000, fair: 1000, size: 500, part: 300, qos: 500, tres: 200 },
      reset: defaults
    };

    const readWeights = () => {
      const weights = {};
      sliders.forEach((slider) => {
        weights[slider.getAttribute("data-weight")] = Number(slider.value);
      });
      return weights;
    };

    const render = () => {
      const weights = readWeights();
      sliders.forEach((slider) => {
        const key = slider.getAttribute("data-weight");
        const out = $(`#w${key.charAt(0).toUpperCase()}${key.slice(1)}Out`);
        if (out) out.textContent = String(weights[key]);
      });

      const scored = jobs
        .map((job) => {
          const parts = {
            age: weights.age * job.age,
            fair: weights.fair * job.fair,
            size: weights.size * job.size,
            part: weights.part * job.part,
            qos: weights.qos * job.qos,
            tres: weights.tres * job.tres
          };
          const total = Object.values(parts).reduce((a, b) => a + b, 0);
          return { ...job, parts, total };
        })
        .sort((a, b) => b.total - a.total);

      const maxPossible = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
      list.innerHTML = scored
        .map((job, index) => {
          const partWidths = Object.entries(job.parts)
            .filter(([, value]) => value > 0.5)
            .map(([key, value]) => {
              const share = (value / maxPossible) * 100;
              return `<span class="prio-part" style="width:${share.toFixed(
                2
              )}%;--o:${(1 - Object.keys(job.parts).indexOf(key) * 0.13).toFixed(2)}" title="${key} ${round(
                value,
                0
              )}"></span>`;
            })
            .join("");
          const meta = Object.entries(job.parts)
            .filter(([, value]) => value > 0.5)
            .map(([key, value]) => `${key} ${round(value, 0)}`)
            .join(" &middot; ");
          return `<li class="prio-row">
            <span class="prio-rank">${index + 1}</span>
            <div class="prio-main">
              <div class="prio-name">${escapeHtml(job.name)} <span class="tag">${escapeHtml(
            job.user
          )}</span> <span class="tag">${escapeHtml(job.req)}</span></div>
              <div class="prio-parts" aria-hidden="true">${partWidths}</div>
              <div class="prio-meta">${meta || "no weighted factor"}</div>
            </div>
            <div class="prio-value">${Math.round(job.total)}<small>priority</small></div>
          </li>`;
        })
        .join("");

      $("#prioOrder").textContent = `Queue order: ${scored[0].name} first, ${scored[scored.length - 1].name} last`;
    };

    sliders.forEach((slider) => slider.addEventListener("input", render));
    $$("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => {
        const preset = presets[button.getAttribute("data-preset")];
        if (!preset) return;
        sliders.forEach((slider) => {
          const key = slider.getAttribute("data-weight");
          slider.value = String(preset[key]);
        });
        $$("[data-preset]").forEach((item) =>
          item.setAttribute("aria-pressed", String(item === button))
        );
        render();
      });
    });
    render();
  }

  /* ---------------------------------------------------------
   * Preemption
   * ------------------------------------------------------- */

  function initPreemption() {
    const type = $("#preemptType");
    if (!type) return;
    const mode = $("#preemptMode");
    const grace = $("#grace");
    const victim = $("#victimSlot");
    const after = $("#afterSlot");
    const status = $("#preemptStatus");

    const render = () => {
      const typeValue = type.value;
      const modeValue = mode.value;
      const graceValue = Number(grace.value);
      $("#graceOut").textContent = `${graceValue} s`;

      victim.className = "preempt-slot low";
      victim.textContent = "ana, low priority, running for 3:12 of 4:00";
      after.className = "preempt-slot";
      after.textContent = "Nothing changes";

      if (typeValue === "none") {
        status.textContent =
          "Preemption is off. The high priority job waits in the queue like everyone else. PreemptType none is the default.";
        return;
      }
      if (modeValue === "OFF") {
        status.textContent =
          "A preemption type is configured, but PreemptMode OFF disables preemption; the documentation describes this pair as the way to turn it off. The high job waits.";
        return;
      }

      after.className = "preempt-slot high";
      after.textContent = "cleo, high priority, now running";

      if (modeValue === "CANCEL") {
        victim.className = "preempt-slot empty";
        victim.textContent = "ana, terminated";
        status.textContent =
          graceValue > 0
            ? `ana receives SIGCONT and SIGTERM, then SIGKILL after ${graceValue} s of grace. The allocation is destroyed.`
            : "GraceTime is 0, so ana's processes are signalled and the allocation is destroyed immediately. Nothing is saved unless the program handles SIGTERM.";
      } else if (modeValue === "REQUEUE") {
        victim.className = "preempt-slot empty";
        victim.textContent = "ana, back to pending (same job ID)";
        status.textContent = `ana is requeued, not destroyed, if the job allowed requeue at submission. It starts again from the beginning. Grace time: ${graceValue} s.`;
      } else if (modeValue === "SUSPEND") {
        after.className = "preempt-slot high";
        after.textContent = "cleo, high priority, now running";
        victim.className = "preempt-slot low";
        victim.textContent = "ana, suspended (S), still holding memory";
        status.textContent =
          "ana is paused, not killed. SUSPEND requires gang scheduling, GraceTime is not used for it, and the paused job still holds memory until it resumes. Whether the preemptor fits depends on the rest of the node.";
      }
    };

    [type, mode, grace].forEach((control) => {
      control.addEventListener("input", render);
      control.addEventListener("change", render);
    });
    render();
  }

  /* ---------------------------------------------------------
   * Node selection plugin
   * ------------------------------------------------------- */

  function initSelect() {
    const target = $("#selectNodes");
    if (!target) return;
    const buttons = $$("[data-select]");

    const nodeCard = (title, segments, used) => `
      <div class="node-cell" style="margin-bottom:var(--sp-75)">
        <b>${escapeHtml(title)}</b>
        <div class="policy-track" style="margin-top:6px">
          ${segments
            .map(
              (segment) =>
                `<span class="${segment.cls}" style="width:${segment.width}%" title="${escapeHtml(
                  segment.label
                )}"></span>`
            )
            .join("")}
        </div>
        <p class="smallprint" style="margin-top:4px">${escapeHtml(used)}</p>
      </div>`;

    const render = (mode) => {
      buttons.forEach((button) =>
        button.setAttribute("aria-pressed", String(button.getAttribute("data-select") === mode))
      );
      if (mode === "linear") {
        target.innerHTML = [
          nodeCard("node 1", [{ cls: "pa", width: 25, label: "alpha 8 cores" }, { cls: "pb", width: 0, label: "" }], "alpha: 8 of 32 cores used, 24 idle"),
          nodeCard("node 2", [{ cls: "pa", width: 25, label: "beta 8 cores" }, { cls: "pb", width: 0, label: "" }], "beta: 8 of 32 cores used, 24 idle"),
          nodeCard("node 3", [{ cls: "pa", width: 25, label: "gamma 8 cores" }, { cls: "pb", width: 0, label: "" }], "gamma: 8 of 32 cores used, 24 idle")
        ].join("");
        $("#selectTitle").textContent = "Whole nodes, exclusive by default";
        $("#selectBody").textContent =
          "Three jobs asking for 8 cores each occupy three whole nodes. 24 cores sit idle on every node, and a fourth job cannot use them.";
        $("#selectNote").textContent =
          "With SelectType=select/linear, a node belongs to one job at a time. The documentation calls it a best fit on consecutive nodes.";
      } else {
        target.innerHTML = nodeCard(
          "node 1",
          [
            { cls: "pa", width: 25, label: "alpha" },
            { cls: "pb", width: 25, label: "beta" },
            { cls: "pa", width: 25, label: "gamma" }
          ],
          "alpha, beta and gamma share one node: 24 of 32 cores used."
        );
        $("#selectTitle").textContent = "One node, three jobs";
        $("#selectBody").textContent =
          "The same three jobs fit on a single node because cons_tres tracks cores as separate consumable resources. Nodes 2 and 3 stay free for other work.";
        $("#selectNote").textContent =
          "With SelectType=select/cons_tres the scheduler can co-schedule jobs on a node, and it accounts memory and GPUs per job. Many sites use this plugin.";
      }
    };

    buttons.forEach((button) =>
      button.addEventListener("click", () => render(button.getAttribute("data-select")))
    );
    render("linear");
  }

  /* ---------------------------------------------------------
   * Isolation switches
   * ------------------------------------------------------- */

  function initIsolation() {
    const target = $("#isoJobs");
    if (!target) return;
    const switches = {
      cores: $("#isoCores"),
      ram: $("#isoRam"),
      devices: $("#isoDevices"),
      tmp: $("#isoTmp"),
      pam: $("#isoPam"),
      affinity: $("#isoAffinity")
    };
    const defaults = { cores: true, ram: true, devices: true, tmp: false, pam: true, affinity: true };

    const jobCard = (which, label, cpuStart, gpuIndex, state) => {
      const constrainedCores = state.cores;
      const chip = (index) => {
        let cls = "chip";
        if (!constrainedCores) cls += " shared";
        else if (index >= cpuStart && index < cpuStart + 4) cls += " on";
        return `<span class="${cls}"></span>`;
      };
      const gpuChip = (index) => {
        let cls = "chip gpu";
        if (!state.devices) cls += " shared";
        else if (index === gpuIndex) cls += " on";
        return `<span class="${cls}"></span>`;
      };
      const mem = state.ram
        ? `<div class="iso-mem"><span class="mem-${which}" style="width:50%"></span><span class="mem-free" style="width:50%"></span></div>
           <p class="smallprint" style="margin-top:2px">${which === "a" ? "64" : "64"} GiB limit, enforced by the kernel</p>`
        : `<div class="iso-mem"><span class="mem-${which}" style="width:100%;opacity:.4"></span></div>
           <p class="smallprint" style="margin-top:2px">no hard limit; --mem only steers placement</p>`;
      return `
        <div class="iso-job job-${which}">
          <h5>${label}</h5>
          <div class="iso-block">
            <div class="iso-block-label">CPU cores${state.affinity ? " (pinned)" : ""}</div>
            <div class="chip-row">${Array.from({ length: 8 }, (_, i) => chip(i)).join("")}</div>
            <p class="smallprint" style="margin-top:2px">${
              state.cores
                ? state.affinity
                  ? `tasks bound to cores ${cpuStart} to ${cpuStart + 3}`
                  : `cpuset allows cores ${cpuStart} to ${cpuStart + 3}, tasks may drift`
                : "every core is visible; nothing binds the tasks"
            }</p>
          </div>
          <div class="iso-block">
            <div class="iso-block-label">Memory</div>
            ${mem}
          </div>
          <div class="iso-block">
            <div class="iso-block-label">GPU devices</div>
            <div class="chip-row">${gpuChip(0)}${gpuChip(1)}</div>
            <p class="smallprint" style="margin-top:2px">${
              state.devices ? "only one device file is visible" : "both GPUs visible to both jobs"
            }</p>
          </div>
          <div class="iso-block">
            <div class="iso-block-label">/tmp</div>
            <p class="smallprint">${
              state.tmp ? "private tmpfs, gone when the job ends" : "shared /tmp on the node"
            }</p>
          </div>
        </div>`;
    };

    const render = () => {
      const state = {
        cores: switches.cores.checked,
        ram: switches.ram.checked,
        devices: switches.devices.checked,
        tmp: switches.tmp.checked,
        pam: switches.pam.checked,
        affinity: switches.affinity.checked
      };

      target.innerHTML = `<div class="iso-jobs">
        ${jobCard("a", "ana: 4 cores, 64 GiB, 1 GPU", 0, 0, state)}
        ${jobCard("b", "ben: 4 cores, 64 GiB, 1 GPU", 4, 1, state)}
      </div>`;

      const modeParts = [];
      if (state.cores || state.ram || state.devices) modeParts.push("cgroup v2, task/cgroup");
      if (state.affinity) modeParts.push("task/affinity");
      if (state.tmp) modeParts.push("namespace/tmpfs");
      $("#isoMode").textContent = modeParts.length ? modeParts.join(" + ") : "no per job limits";

      const facts = [];
      facts.push(
        state.cores
          ? "CPU: a cpuset gives each job its own cores. Without ConstrainCores the scheduler still allocates cores, but a process can use any core on the node."
          : "CPU: cores are allocated on paper only. Both jobs can run on all 8 cores and compete for them."
      );
      facts.push(
        state.ram
          ? "Memory: ConstrainRAMSpace sets a hard ceiling in the job's cgroup. Crossing it makes the kernel kill processes, which Slurm records as OUT_OF_MEMORY."
          : "Memory: no kernel ceiling. A runaway job can consume the node, and the kernel's global OOM killer may choose another job's process."
      );
      facts.push(
        state.devices
          ? "GPU: only the allocated device files are exposed. A job cannot open the other GPU unless it can reach the device another way."
          : "GPU: both device files are visible. The allocation is bookkeeping; nothing stops a job from using the other GPU."
      );
      if (state.affinity) {
        facts.push("CPU pinning: task/affinity binds tasks to the cores in the cpuset, which reduces migration and noisy neighbours.");
      }
      facts.push(
        state.tmp
          ? "Files: the namespace/tmpfs plugin mounts a private /tmp for the job, so two jobs cannot see each other's temporary files. Current releases configure it with NamespaceType=namespace/tmpfs; older ones use JobContainerType=job_container/tmpfs. It does not make the rest of the filesystem private."
          : "Files: /tmp is shared. One job can read another job's temporary files if the permissions allow it."
      );
      facts.push(
        state.pam
          ? "SSH: pam_slurm_adopt only lets a user log in to a node where they already have a job, and pulls the session into it. Root is still allowed."
          : "SSH: without pam_slurm_adopt, anyone who can reach the node can log in to it regardless of the queue."
      );
      facts.push("Not isolated either way: the network, the shared filesystem, and the kernel. This is a shared machine, not a VM.");
      $("#isoFacts").innerHTML = facts.map((fact) => `<p>${escapeHtml(fact)}</p>`).join("");
    };

    Object.values(switches).forEach((control) => control.addEventListener("change", render));
    $("#isoReset").addEventListener("click", () => {
      Object.entries(defaults).forEach(([key, value]) => {
        switches[key].checked = value;
      });
      render();
    });
    render();
  }

  /* ---------------------------------------------------------
   * Which tool
   * ------------------------------------------------------- */

  function initCompare() {
    const buttons = $$("[data-need]");
    if (!buttons.length) return;
    const data = {
      mpi: {
        title: "Reach for Slurm",
        body:
          "A multi node MPI job that must start as one unit is what Slurm was built for: an allocation, a step across every node, and a time limit that returns the hardware.",
        caveat:
          "Kubernetes can do this with extra machinery such as JobSet, an MPI operator and gang scheduling, but you are assembling a scheduler. Slurm will not give you service discovery or rolling deploys."
      },
      dag: {
        title: "Airflow, or a Makefile",
        body:
          "A nightly set of dependent steps is a workflow problem. Airflow, Prefect, Dagster or Snakemake order the steps and retry them. Any step that needs a cluster submits an sbatch job or runs a step inside an allocation.",
        caveat:
          "Slurm's --dependency can chain jobs, and it is fine for a short chain. It has no calendar, no backfill of missed days, and no rich history of task attempts."
      },
      durable: {
        title: "Temporal",
        body:
          "A workflow with retries, timers and durable state, where a crash mid way must resume, is Temporal's job. Temporal remembers where the workflow was and replays it.",
        caveat:
          "If the work is compute heavy, the activity can submit to Slurm. Do not use a durable workflow engine as a cluster scheduler, or the reverse."
      },
      quota: {
        title: "Kueue, on Kubernetes",
        body:
          "Kueue adds queues, quotas, cohorts and preemption in front of the Kubernetes scheduler. It decides when a job is admitted and leaves pod placement and autoscaling to the cluster.",
        caveat:
          "Tightly coupled multi node jobs with MPI and GPUs are still easier on Slurm. Kueue is a quota manager, not a replacement for every Slurm feature."
      },
      service: {
        title: "Kubernetes",
        body:
          "A service that must stay up, restart and receive traffic belongs in Kubernetes. It schedules pods continuously and replaces them when they fail.",
        caveat:
          "A batch queue is the wrong shape for a service, and a service platform is the wrong shape for a four hour GPU job. Many shops run both."
      }
    };
    const title = $("#needTitle");
    const body = $("#needBody");
    const caveat = $("#needCaveat");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const item = data[button.getAttribute("data-need")];
        if (!item) return;
        title.textContent = item.title;
        body.textContent = item.body;
        caveat.textContent = item.caveat;
        buttons.forEach((other) =>
          other.setAttribute("aria-pressed", String(other === button))
        );
      });
    });
  }

  /* ---------------------------------------------------------
   * Quiz
   * ------------------------------------------------------- */

  const EXPLANATIONS = {
    1: "sbatch hands the script to the controller and returns an ID. Whether it runs now or next Tuesday is the scheduler's decision.",
    2: "Memory can be requested per node, per CPU or per GPU, but not more than one of those at a time. The others can be combined freely.",
    3: "Priority means the queue order is the obstacle. The cluster may even have idle hardware that does not fit the higher ranked job's shape.",
    4: "Backfill starts low priority work only when it can finish before the higher priority job's expected start. Otherwise it waits.",
    5: "Cgroups can fence cores, memory and devices. The network, the shared filesystem and the kernel are common to every job on the node.",
    6: "The kernel's OOM killer inside the job cgroup produces OUT_OF_MEMORY. With no memory constraint, the node itself is at risk.",
    7: "Airflow orders dependent steps. Slurm allocates hardware. One coordinates tasks; the other decides which machine runs them."
  };

  function initQuiz() {
    const quiz = $("#quiz");
    if (!quiz) return;
    const questions = $$(".q", quiz);
    const score = $("#quizScore");
    const reset = $("#quizReset");

    const updateScore = () => {
      const answered = questions.filter((q) => q.dataset.answered === "true").length;
      const correct = questions.filter((q) => q.dataset.correct === "true").length;
      score.innerHTML = `Score: <b>${correct}</b> correct of ${answered} answered`;
    };

    questions.forEach((question) => {
      const index = question.getAttribute("data-q");
      const options = $$(".opt", question);
      const feedback = $(".feedback", question);
      options.forEach((option) => {
        option.addEventListener("click", () => {
          if (question.dataset.answered === "true") return;
          question.dataset.answered = "true";
          const isCorrect = option.getAttribute("data-correct") === "true";
          question.dataset.correct = String(isCorrect);
          option.classList.add(isCorrect ? "is-correct" : "is-wrong");
          const right = options.find((item) => item.getAttribute("data-correct") === "true");
          if (!isCorrect && right) right.classList.add("is-correct");
          options.forEach((item) => {
            item.disabled = true;
          });
          feedback.textContent = isCorrect
            ? `Correct. ${EXPLANATIONS[index] || ""}`
            : `Not quite. ${EXPLANATIONS[index] || ""}`;
          updateScore();
        });
      });
    });

    reset.addEventListener("click", () => {
      questions.forEach((question) => {
        delete question.dataset.answered;
        delete question.dataset.correct;
        $$(".opt", question).forEach((option) => {
          option.disabled = false;
          option.classList.remove("is-correct", "is-wrong");
        });
        $(".feedback", question).textContent = "";
      });
      updateScore();
    });

    updateScore();
  }

  /* ---------------------------------------------------------
   * Glossary
   * ------------------------------------------------------- */

  function initGlossary() {
    const list = $("#glossaryList");
    if (!list) return;
    const items = $$(".gloss-item", list);
    const filter = $("#glossFilter");
    const count = $("#glossCount");
    const empty = $("#glossEmpty");

    const render = () => {
      const query = filter.value.trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const match = !query || item.textContent.toLowerCase().includes(query);
        item.hidden = !match;
        if (match) visible += 1;
      });
      count.textContent = `${visible} of ${items.length} terms`;
      empty.hidden = visible !== 0;
    };

    filter.addEventListener("input", render);
    render();
  }

  /* ---------------------------------------------------------
   * Start
   * ------------------------------------------------------- */

  const boot = () => {
    initNav();
    initReveal();
    initScrolly();
    initLoadLab();
    initBuilder();
    initModes();
    initLifeLab();
    initReasons();
    initGantt();
    initPriority();
    initPreemption();
    initSelect();
    initIsolation();
    initCompare();
    initQuiz();
    initGlossary();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
