/* Browser smoke test for the Slurm experiment.
 *
 * Usage (from the repo root, with a static server on :8000):
 *   PLAYWRIGHT_MODULE=/path/to/playwright-core \
 *   CHROMIUM_EXECUTABLE=/path/to/chrome \
 *   node experiments/slurm-schedulers/tests/browser.mjs
 */
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:8000/";
const PAGE_URL = new URL("experiments/slurm-schedulers/", BASE_URL).href;
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || "/tmp/slurm-shots";

const failures = [];
const check = (name, condition, detail = "") => {
  if (condition) {
    console.log(`  ok   ${name}`);
  } else {
    failures.push(`${name}${detail ? `: ${detail}` : ""}`);
    console.log(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
};

const run = async (browser, width, height, label) => {
  console.log(`\n== ${label} (${width}x${height}) ==`);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(PAGE_URL, { waitUntil: "networkidle" });

  const overflow = await page.evaluate(
    () => document.scrollingElement.scrollWidth - window.innerWidth
  );
  check("no horizontal overflow", overflow <= 1, `${overflow}px`);

  check("heading present", (await page.locator("h1").count()) === 1);

  if (width < 960) {
    await page.locator("#navToggle").click();
    check("mobile menu opens", await page.locator("#navRail").evaluate((el) => el.classList.contains("is-open")));
    await page.keyboard.press("Escape");
    check("mobile menu closes", !(await page.locator("#navRail").evaluate((el) => el.classList.contains("is-open"))));
  }

  // Scrollytelling: manual stepping changes the caption
  const captionBefore = await page.locator("#problemCaption p").textContent();
  await page.locator('[data-scrolly-nav="problem"] [data-step-next]').click();
  await page.waitForTimeout(450);
  const captionAfter = await page.locator("#problemCaption p").textContent();
  check("scrolly next changes caption", captionBefore !== captionAfter, `${captionBefore} -> ${captionAfter}`);
  await page.locator('[data-scrolly-nav="problem"] [data-step-prev]').click();
  await page.waitForTimeout(400);

  // Load lab
  await page.locator("#arrivals").fill("40");
  await page.locator("#arrivals").dispatchEvent("input");
  const verdict = await page.locator("#loadVerdict").textContent();
  check("load lab reaches over capacity", /Over capacity/.test(verdict), verdict);

  // sbatch builder
  await page.locator("#optPartition").selectOption("batch");
  await page.waitForTimeout(100);
  const warnText = await page.locator("#warnOut").textContent();
  check("builder flags GPUs on batch", /GPUs on a partition with none/.test(warnText), warnText.slice(0, 60));
  await page.locator('[data-mem="cpu"]').click();
  const scriptText = await page.locator("#scriptOut").textContent();
  check("builder writes mem-per-cpu", /--mem-per-cpu=/.test(scriptText));
  await page.locator("#optArray").check();
  const arrayText = await page.locator("#scriptOut").textContent();
  check("builder writes array with throttle", /--array=0-7%4/.test(arrayText), arrayText.split("\n").find((l) => l.includes("array")));
  await page.locator("#optPartition").selectOption("gpu");
  await page.locator('[data-mem="node"]').click();
  await page.locator("#optArray").uncheck();

  // sbatch vs srun vs salloc
  await page.locator('[data-mode="salloc"]').click();
  const modeNote = await page.locator("#modeNote").textContent();
  check("mode explainer switches", /shell/.test(modeNote), modeNote.slice(0, 40));

  // Lifecycle lab
  await page.locator("#lifeStep").click();
  await page.locator("#lifeStep").click();
  await page.locator("#lifeStep").click();
  const badge = await page.locator("#jobStateBadge").textContent();
  check("lifecycle reaches running", /^R /.test(badge), badge);
  await page.locator('[data-event="oom"]').click();
  check("memory branch reaches OOM", /^OOM/.test(await page.locator("#jobStateBadge").textContent()));
  await page.locator("#lifeReset").click();
  check("lifecycle resets", /^PD/.test(await page.locator("#jobStateBadge").textContent()));

  // Pending reasons
  await page.locator('[data-scenario="3"]').click();
  check("reason explainer changes", /AssocGrpCpuLimit/.test(await page.locator("#reasonTitle").textContent()));

  // Gantt
  const rowsBefore = await page.locator("#ganttRows .bar").count();
  await page.locator('[data-policy="fifo"]').click();
  const fifoWhy = await page.locator("#ganttWhy").textContent();
  check("fifo readout", /waits/.test(fifoWhy), fifoWhy.slice(0, 50));
  await page.locator('[data-policy="backfill"]').click();
  await page.locator("#sHours").fill("1");
  await page.locator("#sHours").dispatchEvent("input");
  const backfillWhy = await page.locator("#ganttWhy").textContent();
  check("backfill readout explains the jump", /ends at 1 h/.test(backfillWhy), backfillWhy.slice(0, 60));
  check("gantt draws bars", rowsBefore >= 4, String(rowsBefore));
  await page.locator("#ganttPlay").click();
  await page.waitForTimeout(600);
  const nowline = await page.locator("#ganttNow").textContent();
  check("gantt play advances", /Hour line at [1-9]/.test(nowline), nowline.slice(0, 40));
  await page.locator("#ganttReset").click();

  // Priority
  await page.locator('[data-preset="age"]').click();
  const order = await page.locator("#prioList .prio-row").first().textContent();
  check("age preset puts epsilon first", /epsilon/.test(order), order.slice(0, 40));
  await page.locator('[data-preset="reset"]').click();

  // Preemption
  await page.locator("#preemptType").selectOption("qos");
  await page.locator("#preemptMode").selectOption("SUSPEND");
  const statusText = await page.locator("#preemptStatus").textContent();
  check("suspend described", /paused/.test(statusText), statusText.slice(0, 40));
  await page.locator("#preemptMode").selectOption("CANCEL");

  // Selection plugin
  await page.locator('[data-select="cons"]').click();
  check("cons_tres shares a node", /single node/.test(await page.locator("#selectBody").textContent()));

  // Isolation
  await page.locator("#isoTmp").check();
  const modeText = await page.locator("#isoMode").textContent();
  check("tmpfs joins the mode", /namespace\/tmpfs/.test(modeText), modeText);
  await page.locator("#isoReset").click();

  // Tool chooser
  await page.locator('[data-need="dag"]').click();
  check("chooser answers DAG", /Airflow/.test(await page.locator("#needTitle").textContent()));

  // Quiz
  await page.locator('.q[data-q="1"] .opt[data-correct="true"]').click();
  check("quiz scores an answer", /1<\/b> correct/.test(await page.locator("#quizScore").innerHTML()));
  await page.locator("#quizReset").click();
  check("quiz resets", /0<\/b> correct of 0/.test(await page.locator("#quizScore").innerHTML()));

  // Glossary
  const terms = await page.locator("#glossaryList .gloss-item").count();
  await page.locator("#glossFilter").fill("backfill");
  const counted = await page.locator("#glossCount").textContent();
  check("glossary filters", /^1 of \d+ terms$/.test(counted), counted);
  check("glossary count matches DOM", counted.endsWith(`of ${terms} terms`), counted);
  await page.locator("#glossFilter").fill("zzzz");
  check("glossary empty state", await page.locator("#glossEmpty").isVisible());
  await page.locator("#glossFilter").fill("");

  check("no console or page errors", errors.length === 0, errors.join(" | ").slice(0, 300));

  await page.screenshot({ path: `${SCREENSHOT_DIR}/${label}.png`, fullPage: false });
  await context.close();
};

await mkdir(SCREENSHOT_DIR, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: process.env.CHROMIUM_ARGS ? JSON.parse(process.env.CHROMIUM_ARGS) : []
});
try {
  await run(browser, 1440, 1000, "desktop");
  await run(browser, 390, 844, "phone");
} finally {
  await browser.close();
}

if (failures.length) {
  console.log(`\n${failures.length} failure(s):`);
  failures.forEach((failure) => console.log(` - ${failure}`));
  process.exitCode = 1;
} else {
  console.log("\nAll checks passed.");
}
