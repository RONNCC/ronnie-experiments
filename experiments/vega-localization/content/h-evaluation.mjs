import calibration from "../labs/h-evaluation.mjs";

export default {
  id: "H",
  slug: "evaluation",
  title: "A localizer is proved by benchmarks, ablations and an honest failure rate",
  topic: "Evaluation and interview",
  intro:
    "This last layer asks two questions: how would you know a rebuilt Vega works, and how would you explain building it. It sits at the end of the bottom-up order because every earlier choice, from geometry to serving, is only justified by a number here. The chapter covers the public benchmarks and what Niantic's own table shows, the ablations that prove each component, the failure modes and the confidence-versus-coverage trade, the metrics a product cares about, a full whiteboard answer to 'rebuild Vega from scratch', and a 30/60/90 plan with sharp questions for the team.",
  lessons: [
    {
      id: "h-benchmarks",
      title: "Five public datasets carry Niantic's claim, and each tests something different",
      concept: "Relocalization benchmarks",
      predict: {
        q: "A method gets 97% of 7-Scenes frames within 5 cm and 5 degrees against one set of reference poses. You score the same predictions against the other published reference poses. What happens?",
        choices: [
          "The score stays within about a point",
          "The score can fall by around 15 points",
          "The score rises, because depth-based references are always more exact",
        ],
        answer: 1,
        why: "ACE's own table lists 97.1% against SfM reference poses and 80.8% against depth-SLAM reference poses on 7-Scenes. The reference algorithm is part of the benchmark, and a study of exactly this effect showed rankings can even reverse.",
      },
      definition:
        "A **relocalization benchmark** is mapping images, query images, reference poses for the queries, and a metric. The reference poses are **pseudo ground truth (pGT)**: output of an offline algorithm such as RGB-D SLAM or structure-from-motion. So a benchmark measures agreement with that algorithm, not with physical truth. Datasets differ in scale, appearance change, mapping coverage and map size. Niantic's Vega post compares Vega with eight methods on five datasets and tags each easy, medium or hard. The tags come from the table's data: **7-Scenes** (easy) is seven small indoor rooms filmed with a handheld Kinect at 640 by 480, with KinectFusion reference tracks. **Cambridge Landmarks** (easy) is five outdoor urban scenes with pedestrians, vehicles and weather change, with SfM reference poses. **Indoor6** (medium) is six larger multi-room indoor scenes filmed over several days, with COLMAP reference poses. **Wayspots** (hard) is ten small outdoor places that ACE's authors cut from the Map-free training set: two independent phone scans each, one for mapping and one for queries. **RIO10** (hard) is a long-term indoor benchmark with changing scenes, adapted from 3RScan.",
      why:
        "A rebuild needs these same five datasets before it needs a final architecture, because they give you a number you can set beside Niantic's table. They also span the claims the product makes: a regression guard (easy), multi-day change (medium), sparse coverage and long-term change (hard). Add Map-free for the one-image claim and Aachen Day-Night for the night claim.",
      example:
        "Read Niantic's table as numbers: mean position error over all frames, in cm, failures replaced by an image-retrieval pose. Vega scores 3 (7-Scenes), 31 (Cambridge), 5 (Indoor6), 15 (Wayspots) and 31 (RIO10), average 17. ACE, which needs minutes to map, gets 1 cm on 7-Scenes but 441 cm on RIO10. MASt3R with Kapture, which needs hours, averages 27 cm mean but 12 cm median, against Vega's 11 cm. Vega is not best everywhere: ACE has the lowest 7-Scenes mean and MASt3R with Kapture the lowest Cambridge mean at 13 cm. The average is the plain mean of five numbers, (3+31+5+15+31)/5 = 17, so large-error datasets dominate it.",
      vega: [
        ["Niantic says", "Vega is compared with eight relocalization methods on five public datasets and ranks first on average. 'Easy' means very good mapping coverage of static scenes; 'hard' means limited coverage, entirely different viewpoints, changed lighting and moved objects. The table also shows whether each method needs seconds, minutes or hours to map."],
        ["Niantic says", "The datasets, read from the table widget's data on Niantic's CDN (a page titled 'draft', so live numbers may differ): 7-Scenes, Cambridge, Indoor6, Wayspots, RIO10. Average mean error 17 cm, average median error 11 cm. The eight baselines are FastForward, E5+1 (ALIKED+LightGlue, shown as ALKD+LG), Reloc3r, MASt3R, ACE, GLACE, ACE-G and MASt3R+Kapture."],
        ["Inferred", "MIT Technology Review's 17 cm average, with no test named, matches Vega's average mean error in this table. That match is our reading, not something either source states."],
      ],
      insider:
        "Build one adapter per dataset that converts to a common record: image, intrinsics K, reference world-to-camera pose, split, scene id. Run the whole suite nightly and store per-frame errors, not just medians, so you can slice by scene, lighting and failure. Report both reference-pose sets for 7-Scenes and 12-Scenes. Make the failure policy explicit: Niantic's table scores a failed frame with a retrieval pose, so a system that abstains needs a separate coverage and accuracy report. Log mapping time and map size next to every accuracy number. Check each licence: the 12-Scenes page says CC BY-NC-SA 4.0, which is non-commercial.",
      fact: "Aachen Day-Night v1.1 has 6,697 reference images and 1,015 queries, 191 of them at night. The original release has 922 queries, 98 at night, so one night failure moves that recall by about one point.",
      trap:
        "Two wrong beliefs: that a benchmark number is true accuracy, and that 'ranks first on average' means best everywhere. The reference poses are another algorithm's output, and this average is a plain mean of five dataset means. A method can win the average while losing individual datasets, as ACE does on 7-Scenes.",
      deeper:
        "Datasets Niantic did not list also matter for a rebuild. **12-Scenes** is four large scenes holding twelve rooms, captured with a Structure.io depth sensor on an iPad, with several sequences per room aligned by global bundle adjustment. **Aachen Day-Night** has daytime database images from the old city of Aachen and phone queries by day and by night; the night images use software HDR. **Map-free** has 655 places, each with one reference image and dozens of metric-pose queries, and its VCRE metric reprojects a 3D grid of virtual points (4 by 7 by 7, 30 cm apart, 1.8 m in front of the camera). Its benchmark demands a confidence estimate along with the pose. **LaMAR** captures with HoloLens 2 and iPhone and aligns trajectories to laser scans; it argues the reference poses of some older benchmarks, Cambridge among them, are not accurate enough for AR, and reports recall at 10 cm and 1 degree. **RIO10** shows that long-term indoor change remains hard. The pseudo-ground-truth paper is the guard rail: report results under more than one reference algorithm when you can.",
      jots: ["Reference poses are another algorithm's output", "Five datasets, three difficulty tags", "Failures scored with a retrieval pose", "Vega wins hard sets, not every easy one"],
      terms: [
        ["Pseudo ground truth (pGT)", "Reference poses produced by an offline algorithm such as SfM or RGB-D SLAM and used as if they were truth."],
        ["Easy and hard dataset", "Easy: dense mapping coverage of static scenes. Hard: sparse coverage, different viewpoints, changed lighting, moved objects."],
        ["Mean versus median error", "The median hides outliers; the mean exposes them, so a gap between the two means extreme failures."],
      ],
      refs: ["h-vega-loc", "h-vega-widget", "h-mit", "h-7scenes", "h-12scenes", "h-posenet", "h-ace", "h-indoor6", "h-rio10", "h-mapfree-paper", "h-mapfree", "h-aachen", "h-sattler", "h-pgt", "h-lamar"],
      check: {
        q: "On Niantic's five-dataset table, which statement about mean position error is true?",
        choices: [
          "Vega has the lowest mean error on all five datasets",
          "Vega has the lowest mean error on Wayspots and RIO10, the two hard datasets",
          "Vega has the lowest mean error only on 7-Scenes",
        ],
        answer: 1,
        why: "On the table, Vega's 15 cm on Wayspots and 31 cm on RIO10 are the lowest. ACE has the lowest 7-Scenes mean (1 cm) and MASt3R with Kapture the lowest Cambridge mean (13 cm). Vega ranks first on the average of the five.",
      },
      ask: [
        "Niantic reports a 17 cm average error over five datasets. What do you want to know before you trust it?",
        "A strong answer asks what the number is: a mean over frames, per-dataset means averaged with equal weight, or a median. It asks how failures are scored (the table substitutes a retrieval pose) and whether any benchmark place appears in the training data, since Wayspots is cut from the Map-free training split. It asks which reference poses were used, because pGT choice moves scores by double-digit points. It compares mean against median (17 versus 11 cm) to size the outliers, and notes the average hides that Vega is not first on every dataset.",
      ],
    },
    {
      id: "h-ablations",
      title: "An ablation grid proves that each component earns its place",
      concept: "Ablation grid",
      definition:
        "An **ablation** removes or varies one component of a system, keeps everything else and the compute fixed, and measures the change on fixed benchmarks. For a rebuilt Vega the components worth isolating are the **map token budget** (how many tokens the compiled map may hold), **pose conditioning** (posed, unposed or mixed training), **time-gap data** (whether episodes pair captures taken months or years apart), the **abstention head** (a learned reject option) and **level-of-detail (LOD) maps**. Others follow: auxiliary heads, teacher distillation, query count. Two kinds exist. Train-time ablations need a retraining run per cell and are expensive, so teams run them at proxy scale: a small model on a small share of the data, then check that rankings hold at full scale. Inference-time ablations need no retraining: change the map size, the number of mapping images or the LOD level at test time. Always add the cost columns: map megabytes, milliseconds, GPU-hours.",
      why:
        "A design with ten moving parts cannot be defended by 'the whole thing works'. Ablations tell you which parts carry the accuracy, which only cost memory, and what to cut when compute runs short. In the interview they are also the honest answer to 'how would you know that component helps', since Niantic has published none for Vega.",
      example:
        "Illustrative grid, made-up numbers. Map tokens per 100 square metres at 64, 256 and 1,024 give median error 31, 14 and 12 cm and map size 0.2, 0.8 and 3.1 MB: the knee is at 256, and 1,024 buys 2 cm for four times the storage. Removing the abstention head leaves median error unchanged but raises wrong-but-accepted answers from 3% to 9% at 90% coverage. Removing time-gap data costs 1 cm on easy sets and 9 cm on the night and years-apart slice. The lesson of the grid is the slice: the average hides which component matters for which condition.",
      vega: [
        ["Niantic says", "Niantic shows two comparisons that act like ablations. Coarse localization with Vega's LOD maps followed by a fine map reached 95.3% localization success on 21 internal test scenes, against 88.9% when MegaLoc retrieval chose the fine map area."],
        ["Niantic says", "On the Map-free leaderboard Vega's median position error is 0.29 m from a single reference image and 0.23 m with a burst of 9 frames, the multi-frame toggle that helps recover scale."],
        ["Inferred", "Niantic has published no training ablations (token budget, pose conditioning, time-gap data, abstention head). The grid here is a plan for a rebuild, not a claim about Vega."],
      ],
      insider:
        "Drive every run from one config file, so a cell is a diff against the base config. Include the base run three times with different seeds, because that gives you the noise floor: any delta smaller than the seed spread is not a finding. Evaluate on held-out places, never held-out frames of training places. Keep per-frame errors so you can slice by easy and hard, day and night, one image and many. Auto-generate the table as Markdown from the run directory. Record GPU-hours per cell, so the final table shows accuracy gained per unit of cost. Freeze the benchmark suite before the first run, so no cell is tuned to its test set.",
      code: {
        lang: "python",
        text: `GRID = {
    "map_tokens_per_100m2": [64, 256, 1024],   # train- and test-time
    "pose_mode":            ["posed", "unposed", "mixed"],
    "min_time_gap_days":    [0, 30, 365],       # which episodes training may use
    "abstain_head":         [False, True],
    "lod_levels":           [1, 3],
}
BASE = dict(map_tokens_per_100m2=256, pose_mode="mixed",
            min_time_gap_days=30, abstain_head=True, lod_levels=3)
SUITE = ["7scenes", "cambridge", "indoor6", "wayspots", "rio10", "mapfree"]

def one_factor_runs(grid, base):
    yield "base", base
    for key, values in grid.items():
        for v in values:
            if v != base[key]:
                yield f"{key}={v}", {**base, key: v}

def run_grid(train, evaluate, seeds=(0, 1, 2)):
    rows = []
    for name, cfg in one_factor_runs(GRID, BASE):
        for seed in seeds:
            model = train(cfg, seed=seed, data_fraction=0.05)  # proxy scale
            per_set = {d: evaluate(model, d) for d in SUITE}   # keeps per-frame errors
            rows.append((name, seed, summarize(per_set)))      # median cm, recall, coverage, MB, ms
    return aggregate(rows)  # mean and std over seeds, delta vs base, per slice`,
      },
      trap:
        "Believing an ablation is any comparison where the full system wins. It compares the full system with exactly one thing changed at equal compute. Beating an older system changes ten things at once and proves none of them. A delta inside the seed noise is also not a result, so one run per cell is a guess.",
      deeper:
        "Proxy-scale grids carry two risks. First, interactions: the token budget and LOD levels trade against each other, and pose conditioning may matter only when the map is small, so one-factor sweeps can miss a combination; run a second pass over the two or three winners jointly. Second, scale effects: a component that helps a small model can wash out in a large one, so verify the ranking of your top and bottom cells at a bigger scale. Statistics matter on small slices. With n queries and success rate p the standard error is sqrt(p(1-p)/n); on a 98-query night split at 90% that is about 3 points, so a 2-point gain is noise. Report confidence intervals, not just means. For the abstention head, never compare overall accuracy: compare accuracy of accepted answers at a fixed coverage, or coverage at a fixed accuracy, otherwise the head looks useless because the answered set shrinks. For inference-time ablations, such as the LOD result above, fix the model and vary only the map. Finally, ablate the data engine as hard as the model: dropping the hardest 10% of episodes often moves the hard slice more than any architecture change.",
      jots: ["Change one thing, hold compute fixed", "Seeds give the noise floor", "Slice results, do not average", "Compare abstention at fixed coverage"],
      terms: [
        ["Ablation grid", "A table of runs, each changing one component of a base configuration, measured on the same benchmarks."],
        ["Proxy-scale run", "A small, cheap training run used to rank design choices before paying for the full-scale run."],
        ["Noise floor", "The spread of results from repeating the same configuration with different seeds."],
      ],
      refs: ["h-vega-loc", "h-vega-widget", "h-megaloc", "h-mapfree"],
      check: {
        q: "In an ablation of the abstention head, which comparison is fair?",
        choices: [
          "Overall accuracy on all queries, with and without the head",
          "Accuracy of accepted answers at the same coverage, with and without the head",
          "Training loss with and without the head",
        ],
        answer: 1,
        why: "The head changes which queries are answered. Overall accuracy ignores the abstain option, and training loss says nothing about deployment behavior. Matching coverage isolates whether the head ranks right answers above wrong ones.",
      },
      ask: [
        "You have budget for five ablations of your Vega rebuild. Which do you run, and what would each tell you?",
        "A strong answer names five and ties each to a decision. Map token budget: where the accuracy-versus-megabytes knee sits, against Niantic's few megabytes per street. Pose conditioning: whether one model can serve posed and unposed mapping. Time-gap data: how much of the night and years-apart slice comes from independent captures. Abstention head: accuracy of accepted answers at fixed coverage. LOD maps: coarse-to-fine against retrieval, as in Niantic's 95.3% versus 88.9%. It states the base config, three seeds, held-out places, proxy scale with a larger-scale check, and per-slice reporting.",
      ],
    },
    {
      id: "h-failures",
      title: "Failure modes are structural, so a localizer must be able to say no",
      concept: "Failure modes and calibration",
      predict: {
        q: "A localizer is right on 90% of all queries. You let it abstain, answering only the 70% of queries where it is most confident. What do you expect for the answered queries?",
        choices: [
          "Accuracy stays at 90%, because abstaining changes nothing about the answers",
          "Accuracy rises above 90% if confidence ranks right answers above wrong ones",
          "Accuracy falls, because the model sees fewer queries",
        ],
        answer: 1,
        why: "Abstaining removes the answers the model trusts least. If confidence carries information, those are disproportionately the wrong ones, so accuracy of accepted answers rises while coverage falls. If confidence is uninformative, nothing improves.",
      },
      definition:
        "A localizer fails in a handful of structural ways. **Repetitive structure**: identical windows, corridors or shelves make two places look alike, which is perceptual aliasing. **Symmetry**: a mirrored or rotationally symmetric building can yield a pose flipped by 180 degrees. **Textureless regions**: blank walls, glass and sky give no distinctive content. **Dynamic scenes**: crowds, vehicles, moved furniture and construction change what the map remembers. **Appearance change**: night, snow, and years of renovation. **Missing overlap**: standing behind an object mapped only from the front. **Scale error**: a single image has no metric scale, so a size guess can shift the whole translation. **Out-of-map queries**: there is no right answer. The key split is between detected failures, where the system abstains, and silent failures, where it returns a confident wrong pose. **Calibration** is the property that makes the first kind possible: a score of 0.9 should be right 90% of the time. Expected calibration error (ECE) measures the gap, and the accuracy-versus-coverage curve shows the price of abstaining.",
      why:
        "A product runs unattended, so the dangerous event is a confident wrong pose, not a wrong pose. Niantic stresses reporting a failure when the pose cannot be determined, and a rebuild must treat abstention as a first-class output with its own training signal, negatives and metric. The lab in this chapter lets you feel the trade.",
      example:
        "Illustrative synthetic set from this chapter's lab: 2,000 attempts, half easy scenes and half hard, with an overconfident model. Accepting everything gives 73.9% accuracy. Accepting only confidence 0.9 or higher gives 94.3% accuracy on 56.8% of queries. On hard scenes alone the same threshold keeps 23.3% of queries at 88.9% accuracy, so one global threshold is either too loose for hard scenes or wastes easy ones. ECE is 4.6% on easy, 7.2% on hard and 5.6% mixed: the model is overconfident most where it is wrong most. These numbers come from a seeded generator, not from Vega.",
      vega: [
        ["Niantic says", "'In the rare cases where Vega cannot determine the query position, it says so and reports a localization failure, an important property of a reliable localization system.' Niantic also says Vega returns a reasonable estimate almost every time on the hard datasets and that its low mean error shows no outlier estimates with extreme errors."],
        ["Published research", "The Map-free paper found that feature-matching methods with a depth-based scale can land arbitrarily far from the truth when geometry fails, that regression methods fail more gracefully, and that regressors then lacked a confidence estimate. Its benchmark requires methods to report confidence."],
        ["Inferred", "How Vega decides to abstain is unpublished. A rebuild would likely combine a learned confidence per predicted coordinate with solver evidence such as the inlier count, then calibrate a threshold per use case."],
      ],
      insider:
        "Build the failure taxonomy as a labelled evaluation set: tag queries by cause using capture metadata (time of day, crowd, symmetric scene) and by hand for a few hundred. Report every metric per tag. Collect confidence signals that cost nothing extra: the inlier count and ratio of the robust solver, mean predicted confidence on inliers, agreement between a coarse and a fine localization, and consistency with the previous frame in a video. Fit the threshold on held-out places, per slice if the product can know the slice. Include wrong-place and out-of-map queries in the test set, otherwise false accepts are invisible. Track a false-accept budget as a hard release gate.",
      trap:
        "Thinking a low failure rate means a safe system. Products die on silent failures: confident wrong poses. A system that abstains on 10% of queries and is right on 99.9% of the rest can be safer than one that answers everything at 97%. Measure accuracy of accepted answers and calibration per slice, not recall alone.",
      deeper:
        "Calibration can be repaired after training. Temperature scaling divides the confidence logit by a scalar fitted on held-out places; it fixes uniform overconfidence but not slice-specific miscalibration. ECE has limits: it depends on binning, and it can be zero for a useless but honest score, so pair it with the accuracy-versus-coverage curve, which has no binning. The threshold itself is a cost decision. If a correct answer is worth 1 and a wrong accepted answer costs 20, accept only when p is at least 20/(1+20), about 0.95, since the expected gain p minus 20(1-p) is then non-negative. For symmetric scenes, returning several hypotheses with scores often beats forcing a single pose. Scale errors need their own metric: report the translation error after optimal scale alignment next to the metric error, which separates a scale failure from a geometry failure. Finally, calibrate per input regime. A single-image map, a thousand-image map and an unposed map have different error distributions, and a threshold fitted on one will miscalibrate the others. Retrain or recalibrate whenever the data engine changes.",
      jots: ["Silent failures are the dangerous ones", "Abstain trades coverage for accuracy", "One global threshold is a compromise", "Threshold follows the cost of a wrong answer"],
      terms: [
        ["Perceptual aliasing", "Two different places looking alike, so a confident match points at the wrong one."],
        ["Calibration and ECE", "Calibrated confidence matches the actual hit rate; ECE is the average gap across confidence bins."],
        ["Accuracy of accepted", "Share of answered queries that are correct, for a given confidence threshold."],
        ["Silent failure", "A wrong result returned with high confidence, so the system does not know it failed."],
      ],
      refs: ["h-vega-loc", "h-vega-widget", "h-mapfree-paper", "h-mapfree"],
      check: {
        q: "A model's confidence is 0.9 on a bin of queries, but only 70% are correct. What does that say?",
        choices: [
          "It is underconfident, so lower thresholds are safe",
          "It is overconfident in that bin, so a 0.9 threshold overstates accuracy",
          "ECE cannot be computed for this bin",
        ],
        answer: 1,
        why: "Mean confidence above actual accuracy is overconfidence. The 20-point gap in that bin adds to ECE in proportion to the bin's share of queries.",
      },
      ask: [
        "How would you train and evaluate Vega's ability to say 'I cannot localize this'?",
        "A strong answer gives four parts. Training: add out-of-map and wrong-place queries to the episodes, and a confidence head trained with a likelihood or correctness target against the true pose error. Signals: solver inliers, predicted confidence and coarse-fine agreement. Evaluation: accuracy of accepted answers against coverage, ECE per slice, and a false-accept rate on out-of-map queries. Decision: a threshold set from the cost of a wrong answer, calibrated on held-out places and re-checked per input regime (one image, many images, unposed). It also reports the failure rate by cause, not a single number.",
      ],
    },
    {
      id: "h-product-metrics",
      title: "A product is judged by success at a threshold, tail latency and cost, not a benchmark average",
      concept: "Product metrics",
      definition:
        "Benchmarks report accuracy. A product also reports **success rate at a threshold**: the share of queries whose error is below a bound chosen for the use case, for example 10 cm and 1 degree for pinning AR content, which is the setting LaMAR reports, or 25 cm and 5 degrees as in the Map-free benchmark. The next group is reliability: the share of queries that abstain, and the **false-accept rate**, wrong answers returned as right. Then speed: **p50, p95 and p99 latency** per query, because averages hide the slow tail, plus map build time per square metre and per image. Then storage and delivery: map size per street or per district. Then **freshness**: how long after a place changes until its map reflects it, and the share of the map older than a set age. Last, **cost**: GPU-seconds and map-delivery cost per localization, and per square metre mapped. A service level objective (SLO) then fixes targets, such as success at 25 cm and 5 degrees above a stated value on a golden set, false accepts below a stated rate, and p95 latency below a stated limit.",
      why:
        "Customers buy a promise, not a leaderboard rank. A rebuild must show it can state an SLO, measure it continuously, and price it. The same numbers also decide what to build next: if p95 is dominated by map fetches, a better encoder is the wrong investment.",
      example:
        "Arithmetic from Niantic's numbers, then Illustrative costs. Half a million images in under 5 minutes means at least 500,000 / 300 = 1,667 images per second, and a 100,000 square metre district means at least 333 square metres per second of mapping. Illustrative: if the build used 8 GPUs at $3 per hour for 5 minutes, one district costs $2.00, or $0.00002 per square metre. Illustrative: if a query takes 100 ms of one $3-per-hour GPU, that is $0.000083 per query, or about $83 per million queries, before map delivery and idle capacity.",
      vega: [
        ["Niantic says", "Localization takes under 100 ms on average per query. A district of more than 100,000 square metres was mapped from half a million images in under 5 minutes, and an entire street's neural map takes a few megabytes."],
        ["Niantic says", "Other fast methods keep every mapping image in memory to build a retrieval shortlist on the fly. Vega's neural map is compiled once and the mapping images are not needed afterwards, so the map can live on a server or on the device."],
        ["Inferred", "Niantic has not published p95 or p99 latency, per-query cost or the hardware behind the timings. Average latency under 100 ms is compatible with a slow tail."],
      ],
      insider:
        "Wire the metrics into the product from the first release. Keep a golden set per customer site: a few hundred queries with trusted poses, replayed on every model or map change. Run shadow mode on live traffic, where the new model answers silently next to the current one and you compare disagreement rates. Use label-free health signals in production, such as the abstain rate and consistency between consecutive frames, because true poses are rare. Break latency into stages (map fetch, encode, decode, solve, network) so the tail has an owner. Alert on drift in the abstain rate, since a jump usually signals a changed place or a bad deploy.",
      fact: "Niantic says Vega localizes a query in under 100 ms on average. It does not publish a p95 or p99 latency, so the tail behavior of the service is unknown.",
      trap:
        "Assuming 'under 100 ms on average' means every query is fast. One in twenty queries can be slow, for example when the map must be fetched or the GPU is cold, and users remember those. Always ask for p95 and p99, the hardware, and whether the map was already loaded.",
      deeper:
        "Tail latency usually comes from outside the model: a cache miss that pulls a map tile over the network, a cold start, queueing behind a batch, or a robust solver that runs more RANSAC iterations on hard queries. Niantic itself notes, for reconstruction timings, that short runs are dominated by start-up time, the same effect you should expect for the first query after a map is loaded. On device versus on server is a metrics decision as much as an architecture one: on device removes the network and keeps the map private but ties accuracy to phone hardware; on server allows a larger model but adds network and per-query cost. Freshness has its own cost curve. Re-mapping a district every night is cheap if mapping takes minutes, as Niantic's numbers suggest, but each remap invalidates cached tiles and needs a version policy. Cost per localization should be compared with the retrieval baseline, whose memory footprint grows with the number of mapping images, while a compiled map's footprint grows with the area covered. State the denominator: per query, per user per month, or per square metre of map.",
      jots: ["Success rate needs a stated threshold", "Report p95 and p99, not the mean", "Freshness and cost are metrics too", "An SLO turns metrics into a promise"],
      terms: [
        ["Success rate at a threshold", "Share of queries with pose error under a chosen translation and rotation bound."],
        ["False-accept rate", "Share of accepted answers, or of queries, where the system returned a wrong pose as if right."],
        ["p95 latency", "The time within which 95% of queries finish; it shows the slow tail that an average hides."],
        ["Service level objective (SLO)", "A measurable target, such as a latency or accuracy bound, that a service promises to meet."],
      ],
      refs: ["h-vega-loc", "h-vega", "h-lamar", "h-mapfree-paper"],
      check: {
        q: "From 'half a million images in under 5 minutes', what is the minimum implied mapping throughput?",
        choices: ["About 167 images per second", "About 1,667 images per second", "About 16,667 images per second"],
        answer: 1,
        why: "5 minutes is 300 seconds, and 500,000 divided by 300 is about 1,667 images per second. This is a lower bound, since the build took under 5 minutes.",
      },
      ask: [
        "Which metrics would you put in the Vega localization SLO, and how would you measure them in production?",
        "A strong answer lists success at a stated threshold on a golden set, false-accept rate on out-of-map and wrong-place queries, abstain rate, p50, p95 and p99 latency split by stage, map build time per square metre, map size per street, freshness, and cost per query and per square metre. For production it adds shadow mode, golden-set replay on every deploy, label-free health signals such as the abstain rate and frame-to-frame consistency, and alerts on drift. It notes the published figures (under 100 ms on average, a few megabytes per street) are averages or scales, not tails.",
      ],
    },
    {
      id: "h-system-design",
      title: "Rebuild Vega from scratch: a whiteboard answer in nine steps",
      concept: "System design answer",
      definition:
        "Answer in nine steps and say which numbers are Niantic's and which are your own. **1. Requirements and SLAs (Niantic numbers).** Query: under 100 ms on average; set your own p95, none is published. Map build: seconds per place, and half a million images covering over 100,000 square metres in under 5 minutes, at least 1,667 images per second. Storage: a few megabytes per street. Inputs: posed or unposed images, unknown intrinsics, one to thousands of mapping images. Output: a pose or an explicit failure. **2. Data engine.** Hundreds of thousands of places, each captured several times, some years apart, co-registered into one metric, gravity-aligned frame, with privacy filtering and splits by place. **3. Episodes.** Sample a mapping set and a query set per place, with controlled overlap, time gap and map size, plus out-of-map negatives. **4. Model.** An image encoder, a map compiler that compresses images into a fixed token budget, a query decoder that predicts scene coordinates and confidence, and a robust solver. **5. Losses.** Reprojection and coordinate losses, a confidence term, auxiliary depth. **6. Infra.** Sharded loaders and sharded training. **7. Serving.** Batched map building, tiled map storage with LOD, a cached query service. **8. Evaluation.** The five-dataset suite, ablations, calibration. **9. Risks.** Data rights, pGT quality, leakage, scale, abstention.",
      why:
        "Interviewers grade structure and honesty at least as much as the architecture. A good answer begins with requirements anchored to published numbers, builds a pipeline whose parts each have a metric, and marks every Vega internals claim as a guess. This lesson is the page to rehearse; the other chapters supply the detail behind each step.",
      example:
        "Illustrative sizing, our assumptions. Data: 300,000 places times 5 captures times 300 images is 450 million images, inside Niantic's 'hundreds of millions'. Tokens: an image at 448 by 336 with 14-pixel patches is 32 by 24 = 768 tokens, so a 72-image episode is about 55,000 input tokens. Map: 2,048 tokens times 768 channels times 2 bytes (fp16) is 3.1 MB, in line with a few megabytes per street. Build compute: a ViT-B encoder costs about 2 x 86 million x 768 = 132 GFLOP per image, so 1,667 images per second needs about 220 TFLOP per second of encoder compute, a few GPUs at realistic utilization. Query budget: encode 15 ms, cross-attention 20 ms, solve 15 ms, network 30 ms, headroom 20 ms is 100 ms.",
      vega: [
        ["Niantic says", "Vega compiles mapping images into a compact neural map in seconds, from known or unknown poses, estimates missing intrinsics, localizes in under 100 ms on average, and reports a failure when it cannot determine the pose. It was trained on hundreds of thousands of places and hundreds of millions of geolocated images, with places captured several times, some years apart. Each map stores only place-unique information; world knowledge lives in the model."],
        ["Niantic says", "Vega is described as a mixture of experts, learned sub-modules each specialized for a spatial task, sharing one neural map of each place. Architecture, parameter count, training data origin and failure rate are not published."],
        ["Published research", "ACE, Niantic's 2023 work, is the stated conceptual ancestor: a scene-agnostic feature backbone with a per-scene regression head trained in about 5 minutes into a 4 MB map."],
        ["Inferred", "The nine-step design is a plausible reconstruction from these constraints, not a description of Vega. Every component choice in steps 4 to 7 is an option you would defend, with an ablation."],
      ],
      insider:
        "Open with two minutes of clarifying questions: posed or unposed, known intrinsics or not, on device or server, which customers and thresholds. State assumptions with numbers, then draw the data flow once: images to episodes to model to map store to query service to eval. Spend the time on three places an interviewer will probe: how ground truth is obtained at scale, how the map is compressed, and how abstention is trained. Name a fallback for each risky component, such as an hloc-style retrieval and matching baseline you can ship in month one if the learned map underperforms. Close with the evaluation plan and the first ablation, which shows you know how to be wrong cheaply.",
      code: {
        lang: "python",
        text: `@dataclass
class NeuralMap:
    tokens: Array["N", "D"]          # fp16 map tokens, a fixed budget per area
    anchors: Array["N", 3]           # metric, gravity-aligned frame
    lod: int; version: str; bbox: Box3
    intrinsics: list[K] | None

@dataclass
class Pose:    R: Array[3, 3]; t: Array[3]; metric: bool; fov_deg: float | None
@dataclass
class Failure: reason: Literal["low_confidence", "out_of_map", "no_overlap", "bad_input"]

def build_map(images: list[Image], poses: list[SE3] | None = None,
              K: list[Intrinsics] | None = None, lod: int = 0) -> NeuralMap:
    """Seconds. Posed: encode and compile. Unposed: infer poses and K first."""

def localize(map: NeuralMap, image: Image, K: Intrinsics | None = None) -> Pose | Failure:
    """Under 100 ms. Query tokens cross-attend map tokens -> scene coordinates
    and confidence -> weighted PnP-RANSAC. K None: solve focal length too.
    Abstain below the calibrated confidence threshold."""

def decode_points(map: NeuralMap) -> PointCloud: ...      # human-readable view
def update_map(map: NeuralMap, images, poses=None) -> NeuralMap: ...`,
      },
      trap:
        "Starting with the model, or presenting guesses as Vega facts. The structure that scores is requirements, data, evaluation, then model. And the architecture is unpublished: say 'a rebuild would likely use a set-to-latent map compiler', never 'Vega uses one'. Claiming internals you cannot source is the fastest way to lose the room.",
      deeper:
        "Model. A rebuild would likely start from a self-supervised ViT encoder, inject known poses and intrinsics as ray embeddings, compress the image tokens into a fixed token budget with Perceiver-style cross-attention, and decode a query by cross-attending to those tokens and regressing dense scene coordinates with a confidence map; a weighted PnP-RANSAC then yields the pose. Regressing coordinates and solving generalizes better than regressing the pose directly. Losses. Reprojection error of predicted coordinates under the known pose, a robust kernel, a confidence term that learns to down-weight unreliable pixels, auxiliary depth or pointmap heads that also give the 'decode the map to a point cloud' ability, and negatives for abstention. Infra. Shard data by place so that all captures of one place stay together, train with FSDP and bf16, evaluate the five-dataset suite every N thousand steps. Serving. Batch map builds, store maps as tiles with LOD levels in object storage, cache hot tiles near the query service. Trade-offs. Bigger token budgets raise accuracy and storage together. Unposed mode costs build time. A compiled map ties maps to a model version, so a model upgrade means re-mapping unless mapping images are retained: a real cost the compact-map design hides.",
      jots: ["Requirements anchored to Niantic's numbers", "Every box has a metric", "Label guesses as guesses", "Name a fallback for each risk"],
      terms: [
        ["Neural map", "A compact learned representation of a place, compiled from mapping images, that a model can query to localize."],
        ["Place-unique information", "What a map must store beyond the model's world knowledge: the specifics of one location."],
        ["Fallback baseline", "A conventional pipeline, such as retrieval plus feature matching, kept as the shippable safety net."],
      ],
      refs: ["h-vega-loc", "h-vega", "h-ace", "h-megaloc"],
      check: {
        q: "Which opening best shows senior judgment in the 'Rebuild Vega' answer?",
        choices: [
          "Draw the transformer architecture and its layer sizes",
          "Clarify inputs and thresholds, then anchor requirements to Niantic's published numbers",
          "Say Vega uses a mixture of experts and describe the router",
        ],
        answer: 1,
        why: "Architecture is unpublished, so leading with it means leading with guesses. Requirements anchored to published numbers (under 100 ms, district in under 5 minutes, few megabytes per street) give the rest of the answer a spine.",
      },
      ask: [
        "Rebuild Niantic's Vega from scratch. Walk me through your design.",
        "Give the two-minute version. Requirements from Niantic's numbers: under 100 ms per query, 500,000 images in under 5 minutes, a few megabytes per street, pose or explicit failure. Data engine of independent, co-registered, metric captures split by place. Episodes of mapping and query sets with controlled overlap, time gap, map size and negatives. Model: encoder, set-to-latent map compiler, query decoder to scene coordinates plus confidence, robust PnP solver. Losses, sharded training, tiled serving with LOD. Evaluation on five datasets, ablations, calibration. Then risks and a fallback baseline. Mark every internal as an inference.",
      ],
    },
    {
      id: "h-roadmap",
      title: "A 30/60/90 plan starts with evaluation and a baseline, not the big model",
      concept: "Roadmap and risks",
      definition:
        "A plan for the first year orders work by what removes the most uncertainty. **Days 1 to 30**: understand and measure. Reproduce the five-dataset suite plus Map-free and Aachen Day-Night, run two baselines (an hloc-style retrieval and matching pipeline, and ACE) to get your own numbers, audit the training data for rights, ground-truth quality and place-level splits, and learn the infrastructure. **Days 31 to 60**: build the loop. Stand up the episode sampler on a data subset, train a small map-compiler model at proxy scale, run the first ablation grid, and put a calibration dashboard next to the accuracy table. **Days 61 to 90**: scale and decide. Train at about a tenth of the data, add the abstention head and unposed mode, prototype serving against a latency budget, and hold a go or no-go review against baselines. **Year one**: full-scale training, LOD maps and sharded city-scale serving, map updates and freshness, cross-view and GPS-denied use cases, and customer SLOs ahead of Niantic's planned January 2027 general availability.",
      why:
        "Hiring panels look for people who sequence risk: measurement before modelling, a baseline before a bet, a small win before a large run. A plan that begins with an eval harness and a data audit shows you know that the hardest parts of Vega are data and evaluation, not the transformer.",
      example:
        "Illustrative milestone gates. Day 30: baselines reproduced within 10% of published numbers on 7-Scenes and Cambridge, harness runs the suite in under 2 hours. Day 60: proxy model beats ACE on the Wayspots slice and the grid has three seeds per cell. Day 90: tenth-scale model within 1.5 times the target median error on RIO10 and Wayspots, abstention reaches 95% accuracy of accepted at 70% coverage, p50 query latency under 100 ms on one GPU with the map resident. If a gate is missed, the plan names the fallback: ship the retrieval baseline and keep training.",
      vega: [
        ["Niantic says", "Vega is available today through custom integrations, with general availability planned for January 2027. Niantic says it will add capabilities as it scales data and model, unlocks more data sources and solves more problems in physical AI."],
        ["Reported", "MIT Technology Review reports early-access customers, including the government of Singapore and the city of Rancho Cordova, and robotics pilots, and says Vega is available through an API."],
        ["Inferred", "The 30/60/90 content and the gates are a proposal for a new engineer on a rebuild-like project, not Niantic's roadmap."],
      ],
      insider:
        "Five risks lead the list, each with a mitigation. Data rights: consent and licence per source, a manifest that records provenance, and opt-out handling. Ground-truth quality: the model can only be as accurate as its labels, so measure pGT error per source and weight or drop the worst. Scale: scaling laws are expensive to learn late, so run small-scale curves early and decide what to scale first. Leakage: benchmark places, such as Wayspots cut from the Map-free training split, must be excluded and time-split. Abstention calibration: treat it as a release gate with a false-accept budget. Add an organizational risk: one owner for the eval suite, so numbers never drift.",
      trap:
        "Proposing to start training the full model in week two. Without a trusted evaluation harness and a data audit, a large run produces an expensive number you cannot interpret, and leaked or mislabelled data stays invisible until a customer finds it. Baselines first; they are also your fallback.",
      deeper:
        "Ask the team sharp questions; they show you read the posts. 1. Is a failure scored as a retrieval fallback, as in your benchmark table, or as an abstain, and what is the false-accept budget per customer? 2. How do you produce ground-truth poses for hundreds of millions of images, and what is their error budget? 3. Wayspots is cut from the Map-free training split of phone scans: how do you keep benchmark places out of training? 4. Is the latency SLA the under 100 ms average or a p95, on what hardware, with the map resident? 5. What does the map hold at each LOD, and how does accuracy degrade per megabyte? 6. Maps are compiled by a model version: does a model upgrade force re-mapping, and are mapping images retained? 7. In the mixture of experts, how are shared map tokens regression-tested when one expert changes? 8. How are consent, licensing and customer-data exclusion handled for training data? 9. Where does Vega fail today, and what is the silent-failure rate on customer sites? 10. What would success look like at 90 days in this role?",
      jots: ["Measure, then model, then scale", "Baseline is also the fallback", "Five risks: rights, labels, scale, leakage, calibration", "Questions show you read the posts"],
      terms: [
        ["Go or no-go review", "A scheduled decision point where results against agreed gates decide whether to continue, change or stop."],
        ["Data leakage", "Benchmark places or captures that also appear in training data, which inflates evaluation."],
      ],
      refs: ["h-vega-loc", "h-mit", "h-ace", "h-mapfree", "h-aachen"],
      check: {
        q: "Which is the best first 30 days for a new engineer on a Vega-like rebuild?",
        choices: [
          "Start the largest feasible training run to learn about scaling",
          "Reproduce benchmarks and baselines, and audit data rights, labels and splits",
          "Design the serving architecture and map storage format",
        ],
        answer: 1,
        why: "Measurement and a data audit remove the most uncertainty and make every later number interpretable. A giant run or a serving design first would build on unmeasured foundations.",
      },
      ask: [
        "What are the biggest risks in rebuilding Vega, and what would you do about each?",
        "Name five. Data rights: provenance manifest, consent per source, opt-out. Ground-truth quality: measure pGT error per source and down-weight bad labels. Scale: early small-scale curves to decide what to scale first. Leakage: split by place and time, exclude benchmark places such as Wayspots. Abstention calibration: a false-accept budget as a release gate, calibration per input regime. For each give a metric, an owner and a fallback. Add that a conventional retrieval and matching pipeline is the safety net while the learned map matures, and that the first 30 days are measurement, not modelling.",
      ],
    },
  ],
  labs: [calibration],
  sources: {
    "h-vega-loc": ["Niantic Spatial · Vega for Localization (Dec 8 2026)", "Neural maps, under 100 ms localization, 500,000-image district in under 5 minutes, five-dataset comparison, failure reporting, LOD maps, general availability plan.", "https://www.nianticspatial.com/blog/vega-localization"],
    "h-vega-widget": ["Niantic Vega localization post, embedded charts (widget page on Niantic's CDN, titled draft)", "Data behind the benchmark table (datasets, eight baselines, mean and median errors), the LOD success rates and the Map-free leaderboard chart.", "https://storage.googleapis.com/nianticspatial-web-cdn/spatialplatform/blog/vega-9433db94/index.html"],
    "h-vega": ["Niantic Spatial · Introducing Vega (Dec 8 2026)", "Mixture-of-experts description, a few megabytes per street, reconstruction speeds and timing notes.", "https://www.nianticspatial.com/blog/vega"],
    "h-mit": ["MIT Technology Review · The creator of Pokemon Go has built an AI model that mirrors the real world (Dec 8 2026)", "Reports a 17 cm average localization error inside a built map, early-access customers and an API rollout.", "https://www.technologyreview.com/2026/12/08/1151617/creator-pokemon-go-ai-model-real-world/"],
    "h-ace": ["Brachmann, Cavallari, Prisacariu · Accelerated Coordinate Encoding (CVPR 2023, arXiv 2305.14059)", "7Scenes and 12Scenes with two reference-pose sets, Cambridge Landmarks, the Wayspots dataset built from the Map-free training split, and mapping times and map sizes.", "https://arxiv.org/abs/2305.14059"],
    "h-mapfree": ["Niantic Spatial · Map-free Visual Relocalization project page", "655 places, one reference image per place, and a benchmark that asks for a confidence estimate.", "https://nianticspatial.com/research/map-free"],
    "h-mapfree-paper": ["Arnold et al. · Map-free Visual Relocalization: Metric Pose Relative to a Single Image (ECCV 2022, arXiv 2210.05494)", "VCRE metric, evaluation protocol, and failure behavior of feature-matching versus regression baselines.", "https://arxiv.org/abs/2210.05494"],
    "h-pgt": ["Brachmann, Humenberger, Rother, Sattler · On the Limits of Pseudo Ground Truth in Visual Camera Re-localisation (ICCV 2021, arXiv 2109.00524)", "Shows that the choice of reference algorithm for pseudo ground truth changes benchmark rankings on 7Scenes and 12Scenes.", "https://arxiv.org/abs/2109.00524"],
    "h-7scenes": ["Microsoft Research · RGB-D Dataset 7-Scenes", "Seven scenes recorded with a handheld Kinect at 640 by 480, KinectFusion ground-truth tracks, train and test sequence split.", "https://www.microsoft.com/en-us/research/project/rgb-d-dataset-7-scenes/"],
    "h-12scenes": ["Valentin et al. · Learning to Navigate the Energy Landscape, 12-Scenes dataset page (Stanford)", "Four large scenes with twelve rooms, Structure.io depth sensor with iPad color camera, globally aligned sequences, CC BY-NC-SA 4.0 licence.", "https://graphics.stanford.edu/projects/reloc/"],
    "h-posenet": ["Kendall, Grimes, Cipolla · PoseNet (arXiv 1505.07427)", "Introduces Cambridge Landmarks: five outdoor urban scenes with clutter and varied lighting and weather.", "https://arxiv.org/abs/1505.07427"],
    "h-indoor6": ["Do, Miksik, DeGol, Park, Sinha · Learning to Detect Scene Landmarks for Camera Localization (CVPR 2022)", "Introduces Indoor6: six indoor scenes filmed over multiple days with COLMAP pseudo ground truth, and notes near-100% recall on 7-Scenes.", "https://openaccess.thecvf.com/content/CVPR2022/papers/Do_Learning_To_Detect_Scene_Landmarks_for_Camera_Localization_CVPR_2022_paper.pdf"],
    "h-rio10": ["Wald, Sattler, Golodetz, Cavallari, Tombari · Beyond Controlled Environments: 3D Camera Re-Localization in Changing Indoor Scenes (ECCV 2020, arXiv 2008.02004)", "RIO10, a long-term indoor camera re-localization benchmark adapted from 3RScan; long-term change remains unsolved.", "https://arxiv.org/abs/2008.02004"],
    "h-aachen": ["visuallocalization.net · Long-term visual localization datasets", "Aachen Day-Night reference and query counts, including the v1.1 release; phone queries by day and night.", "https://www.visuallocalization.net/datasets/"],
    "h-sattler": ["Sattler et al. · Benchmarking 6DOF Outdoor Visual Localization in Changing Conditions (CVPR 2018, arXiv 1707.09092)", "Introduces Aachen Day-Night, RobotCar Seasons and CMU Seasons for day-night, weather and seasonal change.", "https://arxiv.org/abs/1707.09092"],
    "h-lamar": ["Sarlin et al. · LaMAR: Benchmarking Localization and Mapping for Augmented Reality (ECCV 2022, arXiv 2210.10770)", "AR-device benchmark with laser-scan ground truth; argues older benchmarks lack AR-grade ground truth; recall at 10 cm and 1 degree.", "https://arxiv.org/abs/2210.10770"],
    "h-megaloc": ["Berton, Masone · MegaLoc: One Retrieval to Place Them All (arXiv 2502.17237)", "The state-of-the-art image retrieval model Niantic compares Vega's coarse localization against.", "https://arxiv.org/abs/2502.17237"],
  },
};
