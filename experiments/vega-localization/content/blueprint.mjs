// The bottom-up stack for rebuilding a Vega-like localization world model. Ordered bottom to top.
// Evidence pairs are [label, text]. "Niantic says" is only used for statements in Niantic's Vega posts;
// every design choice below is a plan for a rebuild, labeled Inferred. Illustrative means teaching numbers.
export default [
  {
    id: "geometry",
    name: "Geometry and camera physics",
    oneLine: "What a pose is, what a camera sees, and what can and cannot be measured from a single image.",
    builds:
      "A tested library for camera models, SE(3) poses, projection, PnP with RANSAC, two-view geometry and the error metrics. Every later layer relies on its conventions, so they are fixed first.",
    decisions: [
      "Which pose convention (world-to-camera or camera-to-world) and which camera model and distortion you support.",
      "Metric scale: where it comes from when a single image cannot observe it.",
      "Which error metrics and thresholds define success.",
    ],
    evidence: [
      ["Niantic says", "Vega outputs metric poses and estimates calibration when it is missing."],
      ["Inferred", "A rebuild would still use classical geometry as the last step and as the reference for its labels."],
    ],
    chapter: "A",
    lessons: ["a-what-localization", "a-camera-model", "a-poses-se3", "a-pnp-ransac", "a-scale-ambiguity", "b-sfm-maps"],
    refs: ["v-loc"],
  },
  {
    id: "capture",
    name: "Capture and data sources",
    oneLine: "Where hundreds of millions of geolocated images come from, and how clean they are.",
    builds:
      "Capture apps and ingestion for phones, 360 cameras, drones and scanners, plus quality filtering, deduplication and anonymization at scale.",
    decisions: [
      "Which sources to accept, and how much consent and licence you can guarantee.",
      "How many independent revisits per place you require, and how far apart in time.",
      "What you filter out (blur, faces, plates) before the data touches a model.",
    ],
    evidence: [
      ["Niantic says", "Vega was trained on hundreds of millions of geolocated images and places recorded several times, some years apart."],
      ["Inferred", "Niantic has not said which captures make up the training set, so a rebuild must plan its own sources."],
    ],
    chapter: "C",
    lessons: ["c-data-sources", "c-quality-privacy"],
    refs: ["v-loc"],
  },
  {
    id: "ground-truth",
    name: "Ground-truth poses and co-registration",
    oneLine: "Putting every capture of a place into one shared, metric, gravity-aligned frame.",
    builds:
      "A pose pipeline that fuses visual-inertial odometry, SfM and GPS, aligns captures taken months or years apart, and records an error estimate for each label.",
    decisions: [
      "Which source you trust for pose when they disagree, and how you detect a bad label.",
      "How you co-register across seasons and years, where classical matching fails.",
      "How you recover metric scale and gravity direction for each scan.",
    ],
    evidence: [
      ["Niantic says", "Mapping images can come with known poses reported by visual-inertial odometry, SLAM or structure-from-motion software."],
      ["Inferred", "Independent captures of the same place must share one frame for the model to learn how a place changes with time."],
    ],
    chapter: "C",
    lessons: ["c-pseudo-gt", "c-co-registration", "c-metric-scale"],
    refs: ["v-loc"],
  },
  {
    id: "sampling",
    name: "Sampling and episodes",
    oneLine: "Turning a pile of captures into training examples: a mapping set, a query and a controlled difficulty.",
    builds:
      "A sampler that builds episodes from covisibility graphs, varies map size from one image to thousands, mines hard cases and includes queries that should be rejected.",
    decisions: [
      "How hard the queries are: overlap, time gap, lighting, viewpoint.",
      "How map size is sampled, so the same model works from one image to thousands.",
      "How place-balanced the sampler is, and how out-of-map queries are mixed in.",
    ],
    evidence: [
      ["Niantic says", "Vega builds maps from one image up to thousands, and it can report a failure when it cannot determine the pose."],
      ["Inferred", "A model trained once for all map sizes and conditions needs episodic training with varied map budgets and negative queries."],
    ],
    chapter: "D",
    lessons: ["d-episodes", "d-covisibility", "d-hard-cases", "d-map-budget", "d-negatives", "d-curriculum"],
    refs: ["v-loc"],
  },
  {
    id: "encoder",
    name: "Image encoder",
    oneLine: "Turning each image into patch tokens that carry appearance and structure.",
    builds:
      "A vision-transformer backbone initialized from self-supervised pretraining, with handling for resolution and aspect ratio, shared by mapping and query images.",
    decisions: [
      "Which backbone and what resolution, trading accuracy against latency.",
      "Frozen, partly tuned or fully trained backbone.",
      "How non-square images and different fields of view are encoded.",
    ],
    evidence: [
      ["Published research", "FastForward uses a ViT feature extractor on both query and mapping images."],
      ["Inferred", "Niantic has not published Vega's backbone; a rebuild would likely start from a self-supervised ViT."],
    ],
    chapter: "E",
    lessons: ["e-overview", "e-encoder", "b-feedforward-3d"],
    refs: ["v-ff"],
  },
  {
    id: "pose-conditioning",
    name: "Pose conditioning",
    oneLine: "Telling the model where each mapping image was taken, or letting it work that out.",
    builds:
      "A way to inject known poses and intrinsics (ray or Plücker embeddings, camera tokens) into mapping tokens, plus an unposed mode where the model estimates them.",
    decisions: [
      "How camera information enters the tokens: per-patch rays or per-image camera tokens.",
      "One model for posed and unposed input, or two modes.",
      "How missing intrinsics are handled.",
    ],
    evidence: [
      ["Published research", "FastForward fuses each mapping feature with a ray embedding of the camera's position and viewing direction."],
      ["Niantic says", "Vega handles known poses, unknown poses and missing calibration."],
    ],
    chapter: "E",
    lessons: ["e-pose-conditioning"],
    refs: ["v-ff", "v-loc"],
  },
  {
    id: "map-compiler",
    name: "Map compiler and neural map",
    oneLine: "Squeezing all mapping images into a compact code, with levels of detail.",
    builds:
      "A set-to-latent module that compresses many images into a fixed token budget, anchored in space, with several levels of detail and a size you can compute from the area.",
    decisions: [
      "Token budget per area, and how precision falls when one map covers more space.",
      "What to store: place-unique information only, leaving shared world knowledge to the model.",
      "Whether the map can be decoded back to a point cloud for people.",
    ],
    evidence: [
      ["Niantic says", "A neural map holds information unique to a place, is built in seconds, and the mapping images are not needed afterwards."],
      ["Niantic says", "Level-of-detail maps of the same storage size cover areas of different size; a street fits in a few megabytes."],
      ["Inferred", "Perceiver-style cross-attention into a fixed token set is one plausible compiler."],
    ],
    chapter: "E",
    lessons: ["e-map-compiler", "e-moe", "b-lgm", "b-scene-agnostic"],
    refs: ["v-loc", "v-intro"],
  },
  {
    id: "query-decoder",
    name: "Query decoder",
    oneLine: "Reading the map with a query image to produce correspondences instead of guessing a pose.",
    builds:
      "A decoder where query tokens attend to map tokens and output dense scene coordinates with confidence, so a geometric solver can finish the job.",
    decisions: [
      "Predict correspondences and solve, or regress the pose directly.",
      "How confidence is predicted and used downstream.",
      "How multi-frame queries share information to fix scale.",
    ],
    evidence: [
      ["Published research", "Scene coordinate regression (DSAC, ACE) predicts 3D points per pixel and solves pose with RANSAC; absolute pose regression behaves like image retrieval."],
      ["Niantic says", "Vega gives metric output and can use several query frames with known distances to estimate scale."],
      ["Inferred", "Correspondences plus a solver generalize better than direct regression, which is why a rebuild would likely use them."],
    ],
    chapter: "E",
    lessons: ["e-query-decoder", "b-scr", "b-apr"],
    refs: ["v-ace", "v-loc"],
  },
  {
    id: "solver",
    name: "Pose solver and abstention",
    oneLine: "Turning correspondences into a pose, a field of view, and an honest decision to say no.",
    builds:
      "A weighted PnP-RANSAC solver, joint focal length estimation, and an abstention rule that is calibrated against real accuracy.",
    decisions: [
      "Inlier threshold and confidence weighting.",
      "How abstention is decided: solver agreement, confidence head or both.",
      "Which operating point (accuracy against abstain rate) each product uses.",
    ],
    evidence: [
      ["Niantic says", "When Vega cannot determine the position it reports a localization failure."],
      ["Niantic says", "Vega estimates horizontal field of view for photos with unknown calibration."],
      ["Inferred", "A confidence signal from the decoder plus solver inlier statistics is a plausible basis for the failure report."],
    ],
    chapter: "E",
    lessons: ["e-pose-solver", "a-metrics", "h-failures"],
    refs: ["v-loc"],
  },
  {
    id: "training",
    name: "Training objectives and scaling",
    oneLine: "What the model is trained to do, with which losses, and how it scales.",
    builds:
      "Losses (scene-coordinate, reprojection, robust kernels, confidence), auxiliary heads such as depth or semantics, a teacher-bootstrapping plan and training infrastructure for a corpus of hundreds of millions of images.",
    decisions: [
      "Loss mix and robust kernel, including whether to train through the solver.",
      "Which teachers or pseudo-labels to bootstrap from.",
      "What to scale first: data, places, model size.",
    ],
    evidence: [
      ["Niantic says", "Performance and capabilities are expected to scale with training and compute."],
      ["Inferred", "Niantic has not published Vega's recipe or compute budget, so treat every training number in this book as a planning target."],
      ["Inferred", "Auxiliary depth or pointmap decoding would explain how a map can be decoded to a point cloud."],
    ],
    chapter: "F",
    lessons: ["f-objectives", "f-confidence", "f-aux-tasks", "f-teachers", "f-scaling", "f-infra"],
    refs: ["v-intro", "v-loc"],
  },
  {
    id: "systems",
    name: "Systems: map build, hierarchy, serving, updates",
    oneLine: "Building maps in seconds, searching a city coarse-to-fine, answering in under 100 ms, and keeping maps fresh.",
    builds:
      "A map-build service with batching, tiling and hierarchical lookup, a serving path for server or device, delivery and versioning of maps, and a rescan and change-detection loop.",
    decisions: [
      "Server or on-device inference, and where maps live.",
      "How coarse maps route to fine maps, compared with image retrieval.",
      "How often to rebuild, and how to version and roll back.",
    ],
    evidence: [
      ["Niantic says", "Under 100 ms average per query; a district over 100,000 m² from half a million images in under 5 minutes."],
      ["Inferred", "Half a million images in 300 seconds is at least about 1,667 images per second, which implies heavy batching across many GPUs."],
      ["Niantic says", "Maps can be stored separately from the model, on a client's server or on the device."],
    ],
    chapter: "G",
    lessons: ["g-map-build", "g-unposed", "g-hierarchy", "g-serving", "g-uncalibrated", "g-updates", "b-retrieval"],
    refs: ["v-loc"],
  },
  {
    id: "evaluation",
    name: "Evaluation and product metrics",
    oneLine: "Proving it works: benchmarks, ablations, failure analysis, and the numbers a customer cares about.",
    builds:
      "A leakage-safe harness over public and internal benchmarks, per-component ablations, failure galleries and product metrics such as success rate at thresholds and p95 latency.",
    decisions: [
      "Which benchmarks and splits, and how place-level leakage is prevented.",
      "Which thresholds define a successful localization for a product.",
      "How to turn the interview answer into a measurable plan.",
    ],
    evidence: [
      ["Niantic says", "Vega was compared with eight methods on five public datasets (7-Scenes, Cambridge, Indoor6, Wayspots, RIO10) and has the lowest average mean error, 17 cm."],
      ["Niantic says", "On the map-free leaderboard Vega scores 0.29 m, ahead of 35 other entries."],
      ["Reported", "MIT Technology Review reports about 17 cm average inside a built map, matching Niantic's own mean error."],
    ],
    chapter: "H",
    lessons: ["h-benchmarks", "h-ablations", "h-product-metrics", "h-system-design", "h-roadmap", "c-splits"],
    refs: ["v-loc", "v-intro", "v-mit", "v-charts"],
  },
];
